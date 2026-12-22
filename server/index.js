import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import db, { pickCoverByCategory } from './database.js';
import {
  requirePermission,
  requireSuperAdmin,
  verifyToken,
} from './middleware/authMiddleware.js';
import authRoutes from './routes/authRoutes.js';
import loansRouter from './routes/loans.js';
import membersRouter from './routes/members.js';
import reportsRouter from './routes/reports.js';
import settingsRouter from './routes/settings.js';
import userRoutes from './routes/userRoutes.js';
import notificationsRouter from './routes/notifications.js';
import auditLogsRouter from './routes/auditLogs.js';
import importRouter from './routes/importRoutes.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { createNotification } from './utils/notifications.js';
import { logAudit } from './utils/auditLogger.js';
import {
  cleanupTempUploadedFile,
  deleteUploadedFile,
  handleBookUpload,
  isUploadedImagePath,
  UPLOADS_DIR,
} from './middleware/upload.js';
import { sendValidationError, validateBookInput } from './utils/validators.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DIST_DIR = path.resolve(__dirname, '..', 'dist');
const DIST_INDEX_PATH = path.join(DIST_DIR, 'index.html');

const app = express();
app.set('trust proxy', 1);
const PORT = Number(process.env.PORT) || 5000;
const HOST = process.env.HOST?.trim() || '0.0.0.0';
const PRODUCTION_ORIGIN = 'https://smart-library-ul3i.onrender.com';
const DEV_ALLOWED_ORIGINS = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:4173',
  'http://127.0.0.1:4173',
];

function getAllowedCorsOrigins() {
  const configured = (process.env.CORS_ORIGIN || '')
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean);

  const origins = new Set([PRODUCTION_ORIGIN, ...configured]);
  if (process.env.NODE_ENV !== 'production') {
    for (const devOrigin of DEV_ALLOWED_ORIGINS) {
      origins.add(devOrigin);
    }
  }
  return origins;
}

const allowedCorsOrigins = getAllowedCorsOrigins();
const VALID_STATUSES = ['متاح', 'معار'];
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const BOOK_SORT_WHITELIST = {
  id: 'id',
  title: 'title',
  author: 'author',
  category: 'category',
  status: 'status',
  createdAt: 'created_at',
  created_at: 'created_at',
};

function parsePositiveInt(rawValue, fallback, max = Number.MAX_SAFE_INTEGER) {
  if (rawValue === undefined || rawValue === null || rawValue === '') {
    return fallback;
  }
  const parsed = Number(rawValue);
  if (!Number.isInteger(parsed) || parsed < 1) {
    return fallback;
  }
  return Math.min(parsed, max);
}

function parseBookId(rawId) {
  const id = Number(rawId);
  return Number.isInteger(id) && id > 0 ? id : null;
}

// تفعيل CORS بشكل آمن للنطاق السحابي على Render مع دعم Credentials وJWT
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) {
        return callback(null, true);
      }
      const cleanOrigin = origin.trim().replace(/\/+$/, '');
      if (
        allowedCorsOrigins.has('*') ||
        allowedCorsOrigins.has(cleanOrigin)
      ) {
        return callback(null, true);
      }
      return callback(null, false);
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    exposedHeaders: ['Content-Disposition'],
  })
);

app.use(express.json({ limit: '2mb' }));
app.use('/uploads', express.static(UPLOADS_DIR));
app.use('/uploads', (_req, res) => {
  res.status(404).json({
    success: false,
    message: 'الملف المرفق غير متوفر على الخادم حالياً',
  });
});

// مسار فحص حالة الخادم
app.get('/api/health', (_req, res) => {
  res.status(200).json({
    success: true,
    status: 'ok',
    message: 'خادم المكتبة الذكية يعمل بشكل سليم',
    uptimeSeconds: Math.round(process.uptime()),
  });
});

// مسار جلب إحصائيات لوحة التحكم مباشرة من قاعدة بيانات SQLite
app.get('/api/stats', verifyToken, requirePermission('can_view'), (_req, res, next) => {
  try {
    const bookStats = db
      .prepare(
        `SELECT
          COUNT(*) AS totalBooks,
          COALESCE(SUM(CASE WHEN status = 'معار' THEN 1 ELSE 0 END), 0) AS borrowedBooks,
          COALESCE(SUM(CASE WHEN status = 'متاح' THEN 1 ELSE 0 END), 0) AS availableBooks
        FROM books
        WHERE is_deleted = 0`
      )
      .get();

    const memberStats = db
      .prepare('SELECT COUNT(*) AS totalBorrowers FROM members')
      .get();

    return res.status(200).json({
      success: true,
      data: {
        totalBooks: bookStats.totalBooks,
        totalBorrowers: memberStats.totalBorrowers,
        borrowedBooks: bookStats.borrowedBooks,
        availableBooks: bookStats.availableBooks,
      },
    });
  } catch (error) {
    return next(error);
  }
});

// مسارات المصادقة وتسجيل الدخول
app.use('/api/auth', authRoutes);

// مسارات إدارة المستخدمين والصلاحيات
app.use('/api/users', userRoutes);

// مسار جلب قائمة الكتب من قاعدة بيانات SQLite مع البحث والتصفية والفرز وتقسيم الصفحات
app.get('/api/books', verifyToken, requirePermission('can_view'), (req, res, next) => {
  try {
    const {
      search,
      status,
      category,
      dateFrom,
      dateTo,
      sortBy = 'id',
      order = 'ASC',
      page,
      limit,
    } = req.query;

    const cleanStatus = typeof status === 'string' ? status.trim() : '';
    if (cleanStatus && cleanStatus !== 'الكل' && !VALID_STATUSES.includes(cleanStatus)) {
      return res.status(400).json({
        success: false,
        message: 'قيمة حالة الكتاب غير صالحة. القيم المسموحة: متاح، معار',
      });
    }

    const cleanDateFrom = typeof dateFrom === 'string' ? dateFrom.trim() : '';
    const cleanDateTo = typeof dateTo === 'string' ? dateTo.trim() : '';

    if (cleanDateFrom && !ISO_DATE_RE.test(cleanDateFrom)) {
      return res.status(400).json({
        success: false,
        message: 'صيغة تاريخ البداية غير صالحة (YYYY-MM-DD)',
      });
    }

    if (cleanDateTo && !ISO_DATE_RE.test(cleanDateTo)) {
      return res.status(400).json({
        success: false,
        message: 'صيغة تاريخ النهاية غير صالحة (YYYY-MM-DD)',
      });
    }

    if (cleanDateFrom && cleanDateTo && cleanDateFrom > cleanDateTo) {
      return res.status(400).json({
        success: false,
        message: 'يجب أن يكون تاريخ البداية قبل أو مساوياً لتاريخ النهاية',
      });
    }

    const conditions = ['is_deleted = 0'];
    const params = [];

    const cleanSearch = typeof search === 'string' ? search.trim() : '';
    if (cleanSearch) {
      const loweredSearch = cleanSearch.toLowerCase();
      const refCandidate = cleanSearch.replace(/^(#|bk-)/i, '').trim();
      const likeTerm = `%${loweredSearch}%`;
      const refLikeTerm = `%${refCandidate || loweredSearch}%`;
      conditions.push(
        '(LOWER(title) LIKE ? OR LOWER(author) LIKE ? OR LOWER(category) LIKE ? OR CAST(id AS TEXT) LIKE ?)'
      );
      params.push(likeTerm, likeTerm, likeTerm, refLikeTerm);
    }

    if (cleanStatus && cleanStatus !== 'الكل') {
      conditions.push('status = ?');
      params.push(cleanStatus);
    }

    const cleanCategory = typeof category === 'string' ? category.trim() : '';
    if (cleanCategory && cleanCategory !== 'الكل') {
      conditions.push('category = ?');
      params.push(cleanCategory);
    }

    if (cleanDateFrom) {
      conditions.push("date(created_at, 'localtime') >= date(?)");
      params.push(cleanDateFrom);
    }

    if (cleanDateTo) {
      conditions.push("date(created_at, 'localtime') <= date(?)");
      params.push(cleanDateTo);
    }

    const whereClause =
      conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const sortKey = typeof sortBy === 'string' ? sortBy.trim() : 'id';
    const sortColumn = Object.hasOwn(BOOK_SORT_WHITELIST, sortKey)
      ? BOOK_SORT_WHITELIST[sortKey]
      : 'id';
    const sortOrder =
      typeof order === 'string' && order.trim().toUpperCase() === 'DESC'
        ? 'DESC'
        : 'ASC';

    const parsedLimit = parsePositiveInt(limit, 10, 100);
    const requestedPage = parsePositiveInt(page, 1);

    const countRow = db
      .prepare(`SELECT COUNT(*) AS totalCount FROM books ${whereClause}`)
      .get(...params);
    const totalCount = countRow?.totalCount ?? 0;
    const totalPages =
      totalCount === 0 ? 0 : Math.ceil(totalCount / parsedLimit);
    const currentPage =
      totalCount === 0 ? 1 : Math.min(requestedPage, totalPages);
    const offset = (currentPage - 1) * parsedLimit;

    const books = db
      .prepare(
        `SELECT
          id,
          title,
          author,
          category,
          status,
          cover_image AS coverImage,
          COALESCE(file_path, '') AS filePath,
          created_at AS createdAt
        FROM books
        ${whereClause}
        ORDER BY ${sortColumn} ${sortOrder}, id ASC
        LIMIT ? OFFSET ?`
      )
      .all(...params, parsedLimit, offset);

    const categories = db
      .prepare(
        "SELECT DISTINCT category FROM books WHERE is_deleted = 0 AND TRIM(category) != '' ORDER BY category ASC"
      )
      .all()
      .map((row) => row.category);

    return res.status(200).json({
      success: true,
      count: books.length,
      data: books,
      totalCount,
      totalPages,
      currentPage,
      limit: parsedLimit,
      categories,
    });
  } catch (error) {
    return next(error);
  }
});

// مسار إضافة كتاب جديد وحفظه مباشرة في قاعدة بيانات SQLite مع دعم رفع مرفق/صورة
app.post(
  '/api/books',
  verifyToken,
  requirePermission('can_create'),
  handleBookUpload,
  (req, res, next) => {
    try {
      const validation = validateBookInput(req.body, {
        validStatuses: VALID_STATUSES,
      });
      if (validation.hasErrors) {
        cleanupTempUploadedFile(req.file);
        return sendValidationError(res, validation.errors);
      }

      const { title, author, category, status, coverImage } = validation.data;
      const duplicateBook = db
        .prepare(
          'SELECT id FROM books WHERE LOWER(title) = LOWER(?) AND LOWER(author) = LOWER(?) AND is_deleted = 0'
        )
        .get(title, author);
      if (duplicateBook) {
        cleanupTempUploadedFile(req.file);
        return sendValidationError(res, {
          title: 'يوجد كتاب مسجل مسبقاً بنفس العنوان والمؤلف',
        });
      }

      const uploadedPath = req.file ? `/uploads/${req.file.filename}` : '';
      const finalCover =
        uploadedPath && isUploadedImagePath(uploadedPath)
          ? uploadedPath
          : coverImage || pickCoverByCategory(category);

      const result = db
        .prepare(
          'INSERT INTO books (title, author, category, status, cover_image, file_path) VALUES (?, ?, ?, ?, ?, ?)'
        )
        .run(title, author, category, status, finalCover, uploadedPath);

      const createdBook = db
        .prepare(
          "SELECT id, title, author, category, status, cover_image AS coverImage, COALESCE(file_path, '') AS filePath, created_at AS createdAt FROM books WHERE id = ?"
        )
        .get(result.lastInsertRowid);

      createNotification({
        userId: null,
        title: 'إضافة كتاب جديد',
        message: `أضاف ${req.user?.full_name || 'الموظف'} كتاب «${createdBook.title}» إلى فهرس المكتبة.`,
        type: 'success',
      });

      logAudit(
        req,
        'CREATE',
        'book',
        createdBook.id,
        `إضافة كتاب: ${createdBook.title} (${createdBook.author})`
      );

      return res.status(201).json({
        success: true,
        message: 'تمت إضافة الكتاب بنجاح',
        data: createdBook,
      });
    } catch (error) {
      cleanupTempUploadedFile(req.file);
      return next(error);
    }
  }
);

// مسار تعديل بيانات كتاب موجود في قاعدة بيانات SQLite مع دعم استبدال أو حذف المرفق
app.put(
  '/api/books/:id',
  verifyToken,
  requirePermission('can_edit'),
  handleBookUpload,
  (req, res, next) => {
    try {
      const bookId = parseBookId(req.params.id);
      if (!bookId) {
        cleanupTempUploadedFile(req.file);
        return res.status(400).json({
          success: false,
          message: 'معرف الكتاب غير صالح',
        });
      }

      const existingBook = db
        .prepare(
          'SELECT id, title, status, cover_image, file_path FROM books WHERE id = ? AND is_deleted = 0'
        )
        .get(bookId);

      if (!existingBook) {
        cleanupTempUploadedFile(req.file);
        return res.status(404).json({
          success: false,
          message: 'الكتاب المطلوب تعديله غير موجود',
        });
      }

      const validation = validateBookInput(req.body, {
        validStatuses: VALID_STATUSES,
      });
      if (validation.hasErrors) {
        cleanupTempUploadedFile(req.file);
        return sendValidationError(res, validation.errors);
      }

      const { title, author, category, status, coverImage } = validation.data;
      const duplicateBook = db
        .prepare(
          'SELECT id FROM books WHERE LOWER(title) = LOWER(?) AND LOWER(author) = LOWER(?) AND id != ? AND is_deleted = 0'
        )
        .get(title, author, bookId);
      if (duplicateBook) {
        cleanupTempUploadedFile(req.file);
        return sendValidationError(res, {
          title: 'يوجد كتاب آخر مسجل بنفس العنوان والمؤلف',
        });
      }

      const shouldRemoveAttachment =
        req.body?.removeAttachment === 'true' ||
        req.body?.removeAttachment === true;
      const newUploadedPath = req.file ? `/uploads/${req.file.filename}` : null;

      let nextFilePath = existingBook.file_path || '';
      let nextCover = coverImage || pickCoverByCategory(category);

      if (newUploadedPath) {
        nextFilePath = newUploadedPath;
        if (isUploadedImagePath(newUploadedPath)) {
          nextCover = newUploadedPath;
        } else if (existingBook.cover_image?.startsWith('/uploads/')) {
          nextCover = coverImage || pickCoverByCategory(category);
        }
      } else if (shouldRemoveAttachment) {
        nextFilePath = '';
        if (existingBook.cover_image?.startsWith('/uploads/')) {
          nextCover =
            coverImage && !coverImage.startsWith('/uploads/')
              ? coverImage
              : pickCoverByCategory(category);
        }
      } else if (
        existingBook.file_path &&
        isUploadedImagePath(existingBook.file_path) &&
        !coverImage
      ) {
        nextCover = existingBook.file_path;
      }

      db.prepare(
        'UPDATE books SET title = ?, author = ?, category = ?, status = ?, cover_image = ?, file_path = ? WHERE id = ?'
      ).run(title, author, category, status, nextCover, nextFilePath, bookId);

      // تنظيف الملف القديم عند الاستبدال أو الحذف الصريح
      if (
        (newUploadedPath || shouldRemoveAttachment) &&
        existingBook.file_path &&
        existingBook.file_path !== nextFilePath
      ) {
        deleteUploadedFile(existingBook.file_path);
      }
      if (
        existingBook.cover_image &&
        existingBook.cover_image.startsWith('/uploads/') &&
        existingBook.cover_image !== nextCover &&
        existingBook.cover_image !== nextFilePath
      ) {
        deleteUploadedFile(existingBook.cover_image);
      }

      const updatedBook = db
        .prepare(
          "SELECT id, title, author, category, status, cover_image AS coverImage, COALESCE(file_path, '') AS filePath, created_at AS createdAt FROM books WHERE id = ?"
        )
        .get(bookId);

      if (existingBook.status !== updatedBook.status) {
        createNotification({
          userId: null,
          title: 'تغيير حالة كتاب',
          message: `تغيرت حالة كتاب «${updatedBook.title}» من «${existingBook.status}» إلى «${updatedBook.status}».`,
          type: updatedBook.status === 'متاح' ? 'info' : 'warning',
        });
      }

      logAudit(
        req,
        'UPDATE',
        'book',
        updatedBook.id,
        `تعديل كتاب: ${updatedBook.title} (${updatedBook.status})`
      );

      return res.status(200).json({
        success: true,
        message: 'تم تعديل بيانات الكتاب بنجاح',
        data: updatedBook,
      });
    } catch (error) {
      cleanupTempUploadedFile(req.file);
      return next(error);
    }
  }
);

// مسار سلة المهملات للمدير العام فقط (super_admin)
app.get('/api/books/trash', verifyToken, requireSuperAdmin, (_req, res, next) => {
  try {
    const trashedBooks = db
      .prepare(
        `SELECT
          id,
          title,
          author,
          category,
          status,
          cover_image AS coverImage,
          COALESCE(file_path, '') AS filePath,
          created_at AS createdAt,
          deleted_at AS deletedAt
        FROM books
        WHERE is_deleted = 1
        ORDER BY deleted_at DESC, id DESC`
      )
      .all();

    return res.status(200).json({
      success: true,
      count: trashedBooks.length,
      data: trashedBooks,
    });
  } catch (error) {
    return next(error);
  }
});

// مسار الحذف الآمن (Soft Delete): نقل الكتاب إلى سلة المهملات داخل معاملة ذرية (BEGIN / COMMIT / ROLLBACK)
app.delete('/api/books/:id', verifyToken, requirePermission('can_delete'), (req, res, next) => {
  try {
    const bookId = parseBookId(req.params.id);
    if (!bookId) {
      return res.status(400).json({
        success: false,
        message: 'معرف الكتاب غير صالح',
      });
    }

    const softDeleteTx = db.transaction(() => {
      const existingBook = db
        .prepare('SELECT id, title FROM books WHERE id = ? AND is_deleted = 0')
        .get(bookId);

      if (!existingBook) {
        const err = new Error('الكتاب المطلوب حذفه غير موجود');
        err.statusCode = 404;
        throw err;
      }

      const { activeLoansCount } = db
        .prepare(
          "SELECT COUNT(*) AS activeLoansCount FROM loans WHERE book_id = ? AND status != 'مرتجعة'"
        )
        .get(bookId);

      if (activeLoansCount > 0) {
        const err = new Error(
          'لا يمكن حذف الكتاب مؤقتاً لارتباطه بعملية إعارة نشطة غير مرتجعة'
        );
        err.statusCode = 409;
        throw err;
      }

      db.prepare(
        'UPDATE books SET is_deleted = 1, deleted_at = CURRENT_TIMESTAMP WHERE id = ?'
      ).run(bookId);

      return existingBook;
    });

    const deletedBook = softDeleteTx.immediate();

    // تسجيل الإشعار وسجل التدقيق بعد نجاح المعاملة وتنفيذ COMMIT فقط
    createNotification({
      userId: null,
      title: 'نقل كتاب إلى سلة المهملات',
      message: `نقل ${req.user?.full_name || 'المشرف'} كتاب «${deletedBook.title}» إلى سلة المهملات.`,
      type: 'warning',
    });

    logAudit(
      req,
      'DELETE',
      'book',
      bookId,
      `حذف آمن (نقل للسلة): ${deletedBook.title}`
    );

    return res.status(200).json({
      success: true,
      message: 'تم نقل الكتاب إلى سلة المهملات بنجاح',
      id: bookId,
    });
  } catch (error) {
    return next(error);
  }
});

// مسار استعادة كتاب من سلة المهملات داخل معاملة ذرية للمدير العام فقط
app.patch('/api/books/:id/restore', verifyToken, requireSuperAdmin, (req, res, next) => {
  try {
    const bookId = parseBookId(req.params.id);
    if (!bookId) {
      return res.status(400).json({
        success: false,
        message: 'معرف الكتاب غير صالح',
      });
    }

    const restoreBookTx = db.transaction(() => {
      const trashedBook = db
        .prepare(
          'SELECT id, title, author FROM books WHERE id = ? AND is_deleted = 1'
        )
        .get(bookId);

      if (!trashedBook) {
        const err = new Error('الكتاب غير موجود في سلة المهملات');
        err.statusCode = 404;
        throw err;
      }

      const activeConflict = db
        .prepare(
          'SELECT id FROM books WHERE LOWER(title) = LOWER(?) AND LOWER(author) = LOWER(?) AND is_deleted = 0 AND id != ?'
        )
        .get(trashedBook.title, trashedBook.author, bookId);

      if (activeConflict) {
        const err = new Error(
          'يوجد كتاب نشط حالياً بنفس العنوان والمؤلف؛ احذف النسخة النشطة أو عدّلها قبل الاستعادة'
        );
        err.statusCode = 400;
        throw err;
      }

      db.prepare(
        'UPDATE books SET is_deleted = 0, deleted_at = NULL WHERE id = ?'
      ).run(bookId);

      return db
        .prepare(
          "SELECT id, title, author, category, status, cover_image AS coverImage, COALESCE(file_path, '') AS filePath, created_at AS createdAt FROM books WHERE id = ?"
        )
        .get(bookId);
    });

    const restoredBook = restoreBookTx.immediate();

    // تسجيل الإشعار وسجل التدقيق بعد نجاح المعاملة وتنفيذ COMMIT فقط
    createNotification({
      userId: null,
      title: 'استعادة كتاب من السلة',
      message: `استعاد المدير العام كتاب «${restoredBook.title}» من سلة المهملات.`,
      type: 'success',
    });

    logAudit(
      req,
      'UPDATE',
      'book',
      bookId,
      `استعادة كتاب من سلة المهملات: ${restoredBook.title}`
    );

    return res.status(200).json({
      success: true,
      message: 'تمت استعادة الكتاب بنجاح',
      data: restoredBook,
    });
  } catch (error) {
    return next(error);
  }
});

// مسار الحذف النهائي مع فحص FOREIGN KEY وحذف المرفقات بأمان بعد COMMIT
app.delete('/api/books/:id/permanent', verifyToken, requireSuperAdmin, (req, res, next) => {
  try {
    const bookId = parseBookId(req.params.id);
    if (!bookId) {
      return res.status(400).json({
        success: false,
        message: 'معرف الكتاب غير صالح',
      });
    }

    const permanentDeleteTx = db.transaction(() => {
      db.pragma('foreign_keys = ON');

      const existingBook = db
        .prepare('SELECT id, title, cover_image, file_path FROM books WHERE id = ?')
        .get(bookId);

      if (!existingBook) {
        const err = new Error('الكتاب المطلوب حذفه نهائياً غير موجود');
        err.statusCode = 404;
        throw err;
      }

      const { activeLoansCount } = db
        .prepare(
          "SELECT COUNT(*) AS activeLoansCount FROM loans WHERE book_id = ? AND status != 'مرتجعة'"
        )
        .get(bookId);

      if (activeLoansCount > 0) {
        const err = new Error(
          'لا يمكن الحذف النهائي للكتاب لوجود إعارات نشطة مرتبطة به (FOREIGN KEY)؛ يجب إرجاعها أولاً'
        );
        err.statusCode = 409;
        throw err;
      }

      db.prepare('DELETE FROM books WHERE id = ?').run(bookId);

      const fkViolations = db.pragma('foreign_key_check');
      if (Array.isArray(fkViolations) && fkViolations.length > 0) {
        const err = new Error(
          'تعذر الحذف النهائي بسبب انتهاك سلامة المراجع في قاعدة البيانات (FOREIGN KEY)'
        );
        err.statusCode = 409;
        throw err;
      }

      return existingBook;
    });

    const deletedBook = permanentDeleteTx.immediate();

    // حذف الملفات المرفقة بأمان بعد COMMIT فقط وبشرط عدم استخدامها في سجل آخر
    const candidateUploadPaths = [
      deletedBook.file_path,
      deletedBook.cover_image,
    ].filter(
      (item, idx, arr) =>
        typeof item === 'string' &&
        item.trim().startsWith('/uploads/') &&
        arr.indexOf(item) === idx
    );

    const checkUploadRefStmt = db.prepare(
      'SELECT COUNT(*) AS refCount FROM books WHERE file_path = ? OR cover_image = ?'
    );
    for (const uploadPath of candidateUploadPaths) {
      const { refCount } = checkUploadRefStmt.get(uploadPath, uploadPath);
      if (refCount === 0) {
        deleteUploadedFile(uploadPath);
      }
    }

    // تسجيل الإشعار وسجل التدقيق بعد نجاح المعاملة وحذف الملفات
    createNotification({
      userId: null,
      title: 'حذف نهائي لكتاب',
      message: `قام المدير العام بالحذف النهائي لكتاب «${deletedBook.title}» من قاعدة البيانات.`,
      type: 'danger',
    });

    logAudit(
      req,
      'DELETE',
      'book',
      bookId,
      `حذف نهائي من قاعدة البيانات: ${deletedBook.title}`
    );

    return res.status(200).json({
      success: true,
      message: 'تم الحذف النهائي للكتاب من قاعدة البيانات',
      id: bookId,
    });
  } catch (error) {
    return next(error);
  }
});

// مسارات المستعيرين (الأعضاء)
app.use('/api/members', membersRouter);

// مسارات عمليات الإعارة
app.use('/api/loans', loansRouter);

// مسارات التقارير والإحصائيات
app.use('/api/reports', reportsRouter);

// مسارات إعدادات النظام
app.use('/api/settings', settingsRouter);

// مسارات الإشعارات الداخلية
app.use('/api/notifications', notificationsRouter);

// مسارات سجل النشاط والتدقيق (للمدير فقط)
app.use('/api/audit-logs', auditLogsRouter);

// مسار الاستيراد الجماعي من CSV
app.use('/api/import', importRouter);

// مسار تنزيل نسخة احتياطية كاملة ومتسقة من قاعدة بيانات SQLite للمدير العام فقط
app.get(
  '/api/backup/download',
  verifyToken,
  requireSuperAdmin,
  async (req, res, next) => {
    const now = new Date();
    const dateStamp = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    const downloadFilename = `backup-${dateStamp}.sqlite`;
    const tempBackupPath = path.join(
      os.tmpdir(),
      `smart-library-${dateStamp}-${crypto.randomUUID()}.sqlite`
    );

    try {
      await db.backup(tempBackupPath);

      logAudit(
        req,
        'CREATE',
        'backup',
        downloadFilename,
        `تنزيل نسخة احتياطية كاملة لقاعدة البيانات: ${downloadFilename}`
      );

      return res.download(tempBackupPath, downloadFilename, (downloadErr) => {
        fs.unlink(tempBackupPath, () => {});
        if (downloadErr && !res.headersSent) {
          next(downloadErr);
        }
      });
    } catch (error) {
      fs.unlink(tempBackupPath, () => {});
      return next(error);
    }
  }
);

// مسارات /api غير المعروفة تعيد JSON 404 قبل تمرير باقي المسارات إلى SPA
app.use('/api', notFoundHandler);

// خدمة ملفات الواجهة المبنية (dist) على نفس خدمة Render مع SPA Fallback
if (fs.existsSync(DIST_INDEX_PATH)) {
  app.use(
    express.static(DIST_DIR, {
      setHeaders: (res, filePath) => {
        if (filePath.endsWith('index.html')) {
          res.setHeader('Cache-Control', 'no-cache');
        }
      },
    })
  );

  app.use((req, res, next) => {
    if (
      req.method === 'GET' &&
      !req.path.startsWith('/api') &&
      !req.path.startsWith('/uploads')
    ) {
      return res.sendFile(DIST_INDEX_PATH);
    }
    return next();
  });
}

// معالجة المسارات غير المعروفة والأخطاء العامة
app.use(notFoundHandler);
app.use(errorHandler);

app.listen(PORT, HOST, () => {
  console.log(`Smart Library API running on http://${HOST}:${PORT}`);
});
