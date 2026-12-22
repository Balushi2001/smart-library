import { Router } from 'express';
import db from '../database.js';
import {
  requirePermission,
  verifyToken,
} from '../middleware/authMiddleware.js';
import {
  sendValidationError,
  validateLoanInput,
  VALIDATION_SUMMARY_MESSAGE,
} from '../utils/validators.js';
import { createNotification } from '../utils/notifications.js';
import { logAudit } from '../utils/auditLogger.js';

const router = Router();
router.use(verifyToken);
const VALID_LOAN_STATUSES = ['جارية', 'مستحقة', 'مرتجعة'];

const LOAN_SELECT_SQL = `
  SELECT
    l.id,
    l.book_id AS bookId,
    b.title AS bookTitle,
    b.author AS bookAuthor,
    l.member_id AS memberId,
    m.name AS borrowerName,
    m.membership_type AS membershipType,
    l.loan_date AS loanDate,
    l.due_date AS dueDate,
    l.return_date AS returnDate,
    CASE
      WHEN l.status != 'مرتجعة' AND date(l.due_date) < date('now', 'localtime') THEN 'مستحقة'
      ELSE l.status
    END AS status
  FROM loans l
  INNER JOIN books b ON b.id = l.book_id
  INNER JOIN members m ON m.id = l.member_id
`;

function parsePositiveId(rawId) {
  const id = Number(rawId);
  return Number.isInteger(id) && id > 0 ? id : null;
}

function getLoanById(loanId) {
  return db.prepare(`${LOAN_SELECT_SQL} WHERE l.id = ?`).get(loanId);
}

/**
 * GET /api/loans
 * جلب سجل عمليات الإعارة مع دعم التصفية الاختيارية حسب الحالة.
 */
router.get('/', requirePermission('can_view'), (req, res, next) => {
  try {
    const { status } = req.query;

    if (status && !VALID_LOAN_STATUSES.includes(status)) {
      return res.status(400).json({
        success: false,
        message:
          'قيمة حالة الإعارة غير صالحة. القيم المسموحة: جارية، مستحقة، مرتجعة',
      });
    }

    const allLoans = db
      .prepare(`${LOAN_SELECT_SQL} ORDER BY l.id DESC`)
      .all();

    const filteredLoans = status
      ? allLoans.filter((loan) => loan.status === status)
      : allLoans;

    return res.status(200).json({
      success: true,
      count: filteredLoans.length,
      data: filteredLoans,
    });
  } catch (error) {
    return next(error);
  }
});

/**
 * POST /api/loans
 * تسجيل عملية إعارة جديدة وتحديث حالة الكتاب إلى "معار" داخل معاملة واحدة.
 */
router.post('/', requirePermission('can_create'), (req, res, next) => {
  try {
    const rawBody = req.body ?? {};
    const validation = validateLoanInput({
      ...rawBody,
      loanDate:
        rawBody.loanDate && String(rawBody.loanDate).trim()
          ? rawBody.loanDate
          : new Date().toISOString().slice(0, 10),
    });

    if (validation.hasErrors) {
      return sendValidationError(res, validation.errors);
    }

    const {
      bookId: parsedBookId,
      memberId: parsedMemberId,
      loanDate: cleanLoanDate,
      dueDate: cleanDueDate,
    } = validation.data;

    const createLoanTx = db.transaction(() => {
      const settings = db
        .prepare(
          'SELECT max_books_per_member, allow_overdue_borrowing, maintenance_mode FROM settings WHERE id = 1'
        )
        .get();

      if (settings?.maintenance_mode) {
        const err = new Error(
          'تم إيقاف تسجيل الإعارات الجديدة مؤقتاً لأن النظام في وضع الصيانة'
        );
        err.statusCode = 403;
        throw err;
      }

      const book = db
        .prepare('SELECT id, title, status FROM books WHERE id = ? AND is_deleted = 0')
        .get(parsedBookId);

      if (!book) {
        const err = new Error(VALIDATION_SUMMARY_MESSAGE);
        err.statusCode = 400;
        err.fieldErrors = { bookId: 'الكتاب المحدد غير موجود' };
        throw err;
      }

      if (book.status !== 'متاح') {
        const err = new Error(VALIDATION_SUMMARY_MESSAGE);
        err.statusCode = 400;
        err.fieldErrors = { bookId: 'هذا الكتاب معار حالياً ولا يمكن إعارته مرة أخرى' };
        throw err;
      }

      const member = db
        .prepare('SELECT id, status FROM members WHERE id = ?')
        .get(parsedMemberId);

      if (!member) {
        const err = new Error(VALIDATION_SUMMARY_MESSAGE);
        err.statusCode = 400;
        err.fieldErrors = { memberId: 'المستعير المحدد غير موجود' };
        throw err;
      }

      if (member.status === 'موقوف') {
        const err = new Error(VALIDATION_SUMMARY_MESSAGE);
        err.statusCode = 400;
        err.fieldErrors = { memberId: 'عضوية هذا المستعير موقوفة ولا يمكنه الاستعارة' };
        throw err;
      }

      if (settings) {
        const { activeCount } = db
          .prepare(
            "SELECT COUNT(*) AS activeCount FROM loans WHERE member_id = ? AND status != 'مرتجعة'"
          )
          .get(parsedMemberId);

        if (activeCount >= settings.max_books_per_member) {
          const err = new Error(VALIDATION_SUMMARY_MESSAGE);
          err.statusCode = 400;
          err.fieldErrors = {
            memberId: `تجاوز المستعير الحد الأقصى للإعارات النشطة (${settings.max_books_per_member} كتب)`,
          };
          throw err;
        }

        if (!settings.allow_overdue_borrowing) {
          const { overdueCount } = db
            .prepare(
              "SELECT COUNT(*) AS overdueCount FROM loans WHERE member_id = ? AND status != 'مرتجعة' AND date(due_date) < date('now', 'localtime')"
            )
            .get(parsedMemberId);

          if (overdueCount > 0) {
            const err = new Error(VALIDATION_SUMMARY_MESSAGE);
            err.statusCode = 400;
            err.fieldErrors = {
              memberId: 'لا يمكن تسجيل إعارة جديدة لوجود كتب متأخرة لدى هذا المستعير',
            };
            throw err;
          }
        }
      }

      const today = new Date().toISOString().slice(0, 10);
      const initialStatus = cleanDueDate < today ? 'مستحقة' : 'جارية';

      const insertResult = db
        .prepare(
          'INSERT INTO loans (book_id, member_id, loan_date, due_date, status) VALUES (?, ?, ?, ?, ?)'
        )
        .run(
          parsedBookId,
          parsedMemberId,
          cleanLoanDate,
          cleanDueDate,
          initialStatus
        );

      db.prepare("UPDATE books SET status = 'معار' WHERE id = ?").run(
        parsedBookId
      );

      return getLoanById(insertResult.lastInsertRowid);
    });

    const createdLoan = createLoanTx();

    createNotification({
      userId: null,
      title: 'تسجيل إعارة جديدة',
      message: `تمت إعارة كتاب «${createdLoan.bookTitle}» إلى ${createdLoan.borrowerName}.`,
      type: 'info',
    });

    logAudit(
      req,
      'CREATE',
      'loan',
      createdLoan.id,
      `تسجيل إعارة «${createdLoan.bookTitle}» للمستعير ${createdLoan.borrowerName}`
    );

    return res.status(201).json({
      success: true,
      message: 'تم تسجيل عملية الإعارة بنجاح',
      data: createdLoan,
    });
  } catch (error) {
    return next(error);
  }
});

/**
 * PATCH /api/loans/:id/return
 * إرجاع كتاب معار وتحديث حالته في جدول الكتب إلى "متاح".
 */
router.patch('/:id/return', requirePermission('can_edit'), (req, res, next) => {
  try {
    const loanId = parsePositiveId(req.params.id);
    if (!loanId) {
      return res.status(400).json({
        success: false,
        message: 'معرف عملية الإعارة غير صالح',
      });
    }

    const returnLoanTx = db.transaction(() => {
      const loan = db
        .prepare('SELECT id, book_id, status FROM loans WHERE id = ?')
        .get(loanId);

      if (!loan) {
        const err = new Error('عملية الإعارة غير موجودة');
        err.statusCode = 404;
        throw err;
      }

      if (loan.status === 'مرتجعة') {
        const err = new Error('تم تسجيل إرجاع هذا الكتاب مسبقاً');
        err.statusCode = 400;
        throw err;
      }

      const today = new Date().toISOString().slice(0, 10);
      db.prepare(
        "UPDATE loans SET status = 'مرتجعة', return_date = ? WHERE id = ?"
      ).run(today, loanId);

      db.prepare("UPDATE books SET status = 'متاح' WHERE id = ?").run(
        loan.book_id
      );

      return getLoanById(loanId);
    });

    const updatedLoan = returnLoanTx();

    createNotification({
      userId: null,
      title: 'إرجاع كتاب معار',
      message: `تم إرجاع كتاب «${updatedLoan.bookTitle}» من ${updatedLoan.borrowerName}.`,
      type: 'success',
    });

    logAudit(
      req,
      'UPDATE',
      'loan',
      loanId,
      `إرجاع كتاب «${updatedLoan.bookTitle}»`
    );

    return res.status(200).json({
      success: true,
      message: 'تم تسجيل إرجاع الكتاب بنجاح',
      data: updatedLoan,
    });
  } catch (error) {
    return next(error);
  }
});

/**
 * DELETE /api/loans/:id
 * حذف سجل إعارة، وإعادة الكتاب إلى "متاح" إذا لم يكن قد أُرجع بعد.
 */
router.delete('/:id', requirePermission('can_delete'), (req, res, next) => {
  try {
    const loanId = parsePositiveId(req.params.id);
    if (!loanId) {
      return res.status(400).json({
        success: false,
        message: 'معرف عملية الإعارة غير صالح',
      });
    }

    const deleteLoanTx = db.transaction(() => {
      const loan = db
        .prepare('SELECT id, book_id, status FROM loans WHERE id = ?')
        .get(loanId);

      if (!loan) {
        const err = new Error('عملية الإعارة المطلوب حذفها غير موجودة');
        err.statusCode = 404;
        throw err;
      }

      if (loan.status !== 'مرتجعة') {
        db.prepare("UPDATE books SET status = 'متاح' WHERE id = ?").run(
          loan.book_id
        );
      }

      db.prepare('DELETE FROM loans WHERE id = ?').run(loanId);
    });

    deleteLoanTx();

    createNotification({
      userId: null,
      title: 'حذف سجل إعارة',
      message: `تم حذف عملية الإعارة رقم #${loanId} من النظام.`,
      type: 'warning',
    });

    logAudit(
      req,
      'DELETE',
      'loan',
      loanId,
      `حذف عملية الإعارة رقم #${loanId}`
    );

    return res.status(200).json({
      success: true,
      message: 'تم حذف عملية الإعارة بنجاح',
      id: loanId,
    });
  } catch (error) {
    return next(error);
  }
});

export default router;
