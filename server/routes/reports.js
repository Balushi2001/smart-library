import { Router } from 'express';
import db from '../database.js';
import {
  requirePermission,
  verifyToken,
} from '../middleware/authMiddleware.js';
import {
  isValidIsoDate,
  sendValidationError,
  trimString,
} from '../utils/validators.js';

const router = Router();
const VALID_PERIODS = ['all', '30d', '90d'];

function shiftLocalIsoDate(daysOffset) {
  const date = new Date();
  date.setDate(date.getDate() + daysOffset);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function buildDateRangeSeries(startIso, endIso, booksMap, loansMap) {
  const start = new Date(`${startIso}T00:00:00`);
  const end = new Date(`${endIso}T00:00:00`);
  const daysDiff = Math.round((end - start) / (1000 * 60 * 60 * 24));

  // إذا كان النطاق طويلاً جداً نعرض فقط الأيام النشطة أو آخر 30 يوماً
  const effectiveStart =
    daysDiff > 45
      ? new Date(end.getTime() - 29 * 24 * 60 * 60 * 1000)
      : start;

  const series = [];
  const cursor = new Date(effectiveStart);
  while (cursor <= end) {
    const year = cursor.getFullYear();
    const month = String(cursor.getMonth() + 1).padStart(2, '0');
    const day = String(cursor.getDate()).padStart(2, '0');
    const iso = `${year}-${month}-${day}`;
    const booksAdded = booksMap.get(iso) || 0;
    const loanStats = loansMap.get(iso) || { loansCount: 0, returnedCount: 0 };

    series.push({
      date: iso,
      label: `${day}/${month}`,
      booksAdded,
      loansCount: loanStats.loansCount,
      returnedCount: loanStats.returnedCount,
      total: booksAdded + loanStats.loansCount,
    });
    cursor.setDate(cursor.getDate() + 1);
  }
  return series;
}

function buildWhereClause(conditions) {
  return conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
}

function computeReportData({ period = 'all', dateFrom = '', dateTo = '' }) {
  const bookConditions = ['is_deleted = 0'];
  const bookParams = [];

  if (dateFrom) {
    bookConditions.push("date(created_at, 'localtime') >= date(?)");
    bookParams.push(dateFrom);
  }
  if (dateTo) {
    bookConditions.push("date(created_at, 'localtime') <= date(?)");
    bookParams.push(dateTo);
  }

  const loanConditions = [];
  const loanParams = [];
  const joinedLoanConditions = [];
  const joinedLoanParams = [];

  if (dateFrom || dateTo) {
    if (dateFrom) {
      loanConditions.push('date(loan_date) >= date(?)');
      loanParams.push(dateFrom);
      joinedLoanConditions.push('date(l.loan_date) >= date(?)');
      joinedLoanParams.push(dateFrom);
    }
    if (dateTo) {
      loanConditions.push('date(loan_date) <= date(?)');
      loanParams.push(dateTo);
      joinedLoanConditions.push('date(l.loan_date) <= date(?)');
      joinedLoanParams.push(dateTo);
    }
  } else if (period === '30d') {
    loanConditions.push("date(loan_date) >= date('now', 'localtime', '-30 days')");
    joinedLoanConditions.push(
      "date(l.loan_date) >= date('now', 'localtime', '-30 days')"
    );
  } else if (period === '90d') {
    loanConditions.push("date(loan_date) >= date('now', 'localtime', '-90 days')");
    joinedLoanConditions.push(
      "date(l.loan_date) >= date('now', 'localtime', '-90 days')"
    );
  }

  const booksWhere = buildWhereClause(bookConditions);
  const loansWhere = buildWhereClause(loanConditions);
  const joinedLoanJoinCondition =
    joinedLoanConditions.length > 0
      ? joinedLoanConditions.join(' AND ')
      : '1 = 1';

  const bookSummary = db
    .prepare(
      `SELECT
        COUNT(*) AS totalBooks,
        COALESCE(SUM(CASE WHEN status = 'متاح' THEN 1 ELSE 0 END), 0) AS availableBooks,
        COALESCE(SUM(CASE WHEN status = 'معار' THEN 1 ELSE 0 END), 0) AS borrowedBooks
      FROM books
      ${booksWhere}`
    )
    .get(...bookParams);

  const memberSummary = db
    .prepare(
      `SELECT
        COUNT(*) AS totalMembers,
        COALESCE(SUM(CASE WHEN status = 'نشط' THEN 1 ELSE 0 END), 0) AS activeMembers
      FROM members`
    )
    .get();

  const loanSummary = db
    .prepare(
      `SELECT
        COUNT(*) AS totalLoans,
        COALESCE(SUM(CASE WHEN status = 'مرتجعة' THEN 1 ELSE 0 END), 0) AS returnedLoans,
        COALESCE(SUM(CASE WHEN status != 'مرتجعة' AND date(due_date) < date('now', 'localtime') THEN 1 ELSE 0 END), 0) AS overdueLoans,
        COALESCE(SUM(CASE WHEN status != 'مرتجعة' AND date(due_date) >= date('now', 'localtime') THEN 1 ELSE 0 END), 0) AS activeLoans
      FROM loans
      ${loansWhere}`
    )
    .get(...loanParams);

  const totalBooks = bookSummary.totalBooks;
  const totalLoans = loanSummary.totalLoans;

  const summary = {
    totalRecords: totalBooks + totalLoans,
    totalBooks,
    availableBooks: bookSummary.availableBooks,
    borrowedBooks: bookSummary.borrowedBooks,
    utilizationRate:
      totalBooks > 0
        ? Math.round((bookSummary.borrowedBooks / totalBooks) * 100)
        : 0,
    totalMembers: memberSummary.totalMembers,
    activeMembers: memberSummary.activeMembers,
    totalLoans,
    activeLoans: loanSummary.activeLoans,
    overdueLoans: loanSummary.overdueLoans,
    returnedLoans: loanSummary.returnedLoans,
    returnRate:
      totalLoans > 0
        ? Math.round((loanSummary.returnedLoans / totalLoans) * 100)
        : 0,
  };

  // التوزيع حسب الحالة (GROUP BY status)
  const statusRows = db
    .prepare(
      `SELECT status, COUNT(*) AS count
       FROM books
       ${booksWhere}
       GROUP BY status
       ORDER BY count DESC`
    )
    .all(...bookParams);

  const statusDistribution = statusRows.map((row) => ({
    status: row.status,
    count: row.count,
    percent: totalBooks > 0 ? Math.round((row.count / totalBooks) * 100) : 0,
  }));

  // التوزيع حسب التصنيف (GROUP BY category)
  const categoriesRaw = db
    .prepare(
      `SELECT
        category,
        COUNT(*) AS totalCount,
        COALESCE(SUM(CASE WHEN status = 'متاح' THEN 1 ELSE 0 END), 0) AS availableCount,
        COALESCE(SUM(CASE WHEN status = 'معار' THEN 1 ELSE 0 END), 0) AS borrowedCount
      FROM books
      ${booksWhere}
      GROUP BY category
      ORDER BY totalCount DESC, category ASC`
    )
    .all(...bookParams);

  const categories = categoriesRaw.map((row) => ({
    ...row,
    percent: totalBooks > 0 ? Math.round((row.totalCount / totalBooks) * 100) : 0,
  }));

  // حركة آخر 30 يوماً (أو النطاق المحدد) حسب التاريخ
  const activityEnd = dateTo || shiftLocalIsoDate(0);
  const activityStart = dateFrom || shiftLocalIsoDate(-29);

  const dailyBooksRows = db
    .prepare(
      `SELECT
        date(created_at, 'localtime') AS activityDate,
        COUNT(*) AS booksAdded
      FROM books
      WHERE is_deleted = 0
        AND date(created_at, 'localtime') >= date(?)
        AND date(created_at, 'localtime') <= date(?)
      GROUP BY date(created_at, 'localtime')
      ORDER BY activityDate ASC`
    )
    .all(activityStart, activityEnd);

  const dailyLoanRows = db
    .prepare(
      `SELECT
        date(loan_date) AS activityDate,
        COUNT(*) AS loansCount,
        COALESCE(SUM(CASE WHEN status = 'مرتجعة' THEN 1 ELSE 0 END), 0) AS returnedCount
      FROM loans
      WHERE date(loan_date) >= date(?)
        AND date(loan_date) <= date(?)
      GROUP BY date(loan_date)
      ORDER BY activityDate ASC`
    )
    .all(activityStart, activityEnd);

  const booksByDate = new Map(
    dailyBooksRows.map((row) => [row.activityDate, row.booksAdded])
  );
  const loansByDate = new Map(
    dailyLoanRows.map((row) => [
      row.activityDate,
      { loansCount: row.loansCount, returnedCount: row.returnedCount },
    ])
  );

  const dailyActivity = buildDateRangeSeries(
    activityStart,
    activityEnd,
    booksByDate,
    loansByDate
  );

  const topBooks = db
    .prepare(
      `SELECT
        b.id,
        b.title,
        b.author,
        b.category,
        b.status,
        COUNT(CASE WHEN ${joinedLoanJoinCondition} THEN l.id END) AS loanCount
      FROM books b
      LEFT JOIN loans l ON l.book_id = b.id
      ${booksWhere.replace('is_deleted = 0', 'b.is_deleted = 0').replaceAll('created_at', 'b.created_at')}
      GROUP BY b.id
      ORDER BY loanCount DESC, b.id ASC
      LIMIT 10`
    )
    .all(...joinedLoanParams, ...bookParams);

  const topMembers = db
    .prepare(
      `SELECT
        m.id,
        m.name,
        m.membership_type AS membershipType,
        m.status,
        COUNT(CASE WHEN ${joinedLoanJoinCondition} THEN l.id END) AS totalLoans,
        COUNT(CASE WHEN ${joinedLoanJoinCondition} AND l.status != 'مرتجعة' THEN l.id END) AS activeLoans
      FROM members m
      LEFT JOIN loans l ON l.member_id = m.id
      GROUP BY m.id
      ORDER BY totalLoans DESC, activeLoans DESC, m.id ASC
      LIMIT 5`
    )
    .all(...joinedLoanParams, ...joinedLoanParams);

  const membershipBreakdown = db
    .prepare(
      `SELECT
        membership_type AS membershipType,
        COUNT(*) AS count
      FROM members
      GROUP BY membership_type
      ORDER BY count DESC`
    )
    .all();

  const overdueList = db
    .prepare(
      `SELECT
        l.id,
        b.title AS bookTitle,
        m.name AS borrowerName,
        COALESCE(m.phone, '') AS borrowerPhone,
        l.loan_date AS loanDate,
        l.due_date AS dueDate,
        MAX(1, CAST(julianday('now', 'localtime') - julianday(l.due_date) AS INTEGER)) AS daysOverdue
      FROM loans l
      INNER JOIN books b ON b.id = l.book_id
      INNER JOIN members m ON m.id = l.member_id
      WHERE l.status != 'مرتجعة'
        AND date(l.due_date) < date('now', 'localtime')
        AND ${joinedLoanJoinCondition}
      ORDER BY l.due_date ASC`
    )
    .all(...joinedLoanParams);

  return {
    period,
    dateFrom,
    dateTo,
    activityRange: { from: activityStart, to: activityEnd },
    generatedAt: new Date().toISOString(),
    summary,
    statusDistribution,
    categories,
    dailyActivity,
    topBooks,
    topMembers,
    membershipBreakdown,
    overdueList,
  };
}

function handleReportRequest(req, res, next) {
  try {
    const period =
      typeof req.query.period === 'string' &&
      VALID_PERIODS.includes(req.query.period)
        ? req.query.period
        : 'all';

    const dateFrom = trimString(req.query.dateFrom);
    const dateTo = trimString(req.query.dateTo);

    const errors = {};
    if (dateFrom && !isValidIsoDate(dateFrom)) {
      errors.dateFrom = 'صيغة تاريخ البداية غير صالحة (YYYY-MM-DD)';
    }
    if (dateTo && !isValidIsoDate(dateTo)) {
      errors.dateTo = 'صيغة تاريخ النهاية غير صالحة (YYYY-MM-DD)';
    }
    if (!errors.dateFrom && !errors.dateTo && dateFrom && dateTo && dateFrom > dateTo) {
      errors.dateTo = 'يجب أن يكون تاريخ النهاية مساوياً أو بعد تاريخ البداية';
    }

    if (Object.keys(errors).length > 0) {
      return sendValidationError(res, errors);
    }

    const reportData = computeReportData({ period, dateFrom, dateTo });

    return res.status(200).json({
      success: true,
      data: reportData,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * GET /api/reports/summary
 * ملخص التقارير المجمعة من SQLite مع التصفية بالتاريخ وحركة آخر 30 يوماً.
 */
router.get(
  '/summary',
  verifyToken,
  requirePermission('can_view'),
  handleReportRequest
);

/**
 * GET /api/reports
 * مسار متوافق لجلب التقارير التحليلية.
 */
router.get(
  '/',
  verifyToken,
  requirePermission('can_view'),
  handleReportRequest
);

export default router;
