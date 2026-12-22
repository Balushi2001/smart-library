import { Router } from 'express';
import db, { pickCoverByCategory } from '../database.js';
import {
  requirePermission,
  verifyToken,
} from '../middleware/authMiddleware.js';
import { validateBookInput } from '../utils/validators.js';
import { createNotification } from '../utils/notifications.js';
import { logAudit } from '../utils/auditLogger.js';

const router = Router();
const VALID_BOOK_STATUSES = ['متاح', 'معار'];
const MAX_IMPORT_ROWS = 500;

function normalizeBookStatus(rawStatus) {
  if (rawStatus === undefined || rawStatus === null || String(rawStatus).trim() === '') {
    return 'متاح';
  }
  const clean = String(rawStatus).trim();
  const lower = clean.toLowerCase();
  if (lower === 'available') return 'متاح';
  if (lower === 'borrowed') return 'معار';
  return clean;
}

/**
 * POST /api/import
 * استيراد جماعي لبيانات الكتب داخل معاملة SQLite مع التحقق وتقرير المتخطاة.
 */
router.post('/', verifyToken, requirePermission('can_create'), (req, res, next) => {
  try {
    const { rows } = req.body ?? {};

    if (!Array.isArray(rows) || rows.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'يرجى إرسال مصفوفة صفوف صالحة وغير فارغة للاستيراد',
      });
    }

    if (rows.length > MAX_IMPORT_ROWS) {
      return res.status(400).json({
        success: false,
        message: `الحد الأقصى للاستيراد في الدفعة الواحدة هو ${MAX_IMPORT_ROWS} صف`,
      });
    }

    const importTx = db.transaction((inputRows) => {
      const checkDupStmt = db.prepare(
        'SELECT id FROM books WHERE LOWER(title) = LOWER(?) AND LOWER(author) = LOWER(?) AND is_deleted = 0'
      );
      const insertStmt = db.prepare(
        'INSERT INTO books (title, author, category, status, cover_image, file_path) VALUES (?, ?, ?, ?, ?, ?)'
      );

      const batchSeenKeys = new Set();
      const skippedRows = [];
      let insertedCount = 0;

      inputRows.forEach((rawRow, index) => {
        const rowObj = rawRow && typeof rawRow === 'object' ? rawRow : {};
        const rowNumber =
          Number.isInteger(Number(rowObj.rowNumber)) && Number(rowObj.rowNumber) > 0
            ? Number(rowObj.rowNumber)
            : index + 1;

        const normalizedPayload = {
          title: rowObj.title,
          author: rowObj.author,
          category: rowObj.category,
          status: normalizeBookStatus(rowObj.status),
        };

        const validation = validateBookInput(normalizedPayload, {
          validStatuses: VALID_BOOK_STATUSES,
        });

        if (validation.hasErrors) {
          const reason = Object.values(validation.errors).join('؛ ');
          skippedRows.push({
            rowNumber,
            title: String(rowObj.title || '').trim() || `#${rowNumber}`,
            reason,
          });
          return;
        }

        const { title, author, category, status } = validation.data;
        const dedupeKey = `${title.toLowerCase()}::${author.toLowerCase()}`;

        if (batchSeenKeys.has(dedupeKey)) {
          skippedRows.push({
            rowNumber,
            title,
            reason: 'صف مكرر بنفس عنوان الكتاب والمؤلف داخل ملف الاستيراد',
          });
          return;
        }

        const existingInDb = checkDupStmt.get(title, author);
        if (existingInDb) {
          skippedRows.push({
            rowNumber,
            title,
            reason: 'الكتاب مسجل مسبقاً في قاعدة البيانات بنفس العنوان والمؤلف',
          });
          return;
        }

        batchSeenKeys.add(dedupeKey);
        insertStmt.run(
          title,
          author,
          category,
          status,
          pickCoverByCategory(category),
          ''
        );
        insertedCount += 1;
      });

      return {
        insertedCount,
        skippedCount: skippedRows.length,
        skippedRows,
      };
    });

    // تنفيذ الاستيراد بالكامل داخل معاملة ذرية (BEGIN / COMMIT / ROLLBACK)
    const report = importTx.immediate(rows);

    // تسجيل الإشعار وسجل التدقيق فقط بعد نجاح المعاملة وتنفيذ COMMIT
    if (report.insertedCount > 0) {
      createNotification({
        userId: null,
        title: 'استيراد جماعي من CSV',
        message: `أضاف ${req.user?.full_name || 'الموظف'} عدد ${report.insertedCount} كتاب عبر الاستيراد الجماعي (تخطي ${report.skippedCount}).`,
        type: 'success',
      });

      logAudit(
        req,
        'CREATE',
        'book',
        null,
        `استيراد CSV جماعي: إدخال ${report.insertedCount}، تخطي ${report.skippedCount}`
      );
    }

    return res.status(200).json({
      success: true,
      message: `تمت معالجة ${rows.length} صف: نجح إدخال ${report.insertedCount} وتخطي ${report.skippedCount}`,
      totalRows: rows.length,
      insertedCount: report.insertedCount,
      skippedCount: report.skippedCount,
      skippedRows: report.skippedRows,
    });
  } catch (error) {
    return next(error);
  }
});

export default router;
