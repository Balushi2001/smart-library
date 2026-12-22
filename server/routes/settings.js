import { Router } from 'express';
import db, { DEFAULT_SETTINGS } from '../database.js';
import {
  requirePermission,
  verifyToken,
} from '../middleware/authMiddleware.js';
import {
  sendValidationError,
  validateSettingsInput,
} from '../utils/validators.js';
import { logAudit } from '../utils/auditLogger.js';

const router = Router();
router.use(verifyToken, (req, res, next) => {
  if (req.user?.role === 'viewer') {
    return res.status(403).json({
      success: false,
      message: 'صفحة الإعدادات غير متاحة لصلاحية المشاهد',
    });
  }
  return next();
});

const SETTINGS_SELECT_SQL = `
  SELECT
    library_name AS libraryName,
    library_email AS libraryEmail,
    library_phone AS libraryPhone,
    default_loan_days AS defaultLoanDays,
    max_books_per_member AS maxBooksPerMember,
    allow_overdue_borrowing AS allowOverdueBorrowing,
    enable_due_reminders AS enableDueReminders,
    maintenance_mode AS maintenanceMode,
    updated_at AS updatedAt
  FROM settings
  WHERE id = 1
`;

function serializeSettings(row) {
  return {
    libraryName: row.libraryName,
    libraryEmail: row.libraryEmail,
    libraryPhone: row.libraryPhone,
    defaultLoanDays: row.defaultLoanDays,
    maxBooksPerMember: row.maxBooksPerMember,
    allowOverdueBorrowing: Boolean(row.allowOverdueBorrowing),
    enableDueReminders: Boolean(row.enableDueReminders),
    maintenanceMode: Boolean(row.maintenanceMode),
    updatedAt: row.updatedAt,
  };
}

/**
 * GET /api/settings
 * جلب إعدادات النظام المحفوظة في قاعدة البيانات.
 */
router.get('/', requirePermission('can_view'), (_req, res, next) => {
  try {
    const row = db.prepare(SETTINGS_SELECT_SQL).get();
    return res.status(200).json({
      success: true,
      data: serializeSettings(row),
    });
  } catch (error) {
    return next(error);
  }
});

/**
 * PUT /api/settings
 * تحديث إعدادات النظام وحفظها في SQLite.
 */
router.put('/', requirePermission('can_edit'), (req, res, next) => {
  try {
    const validation = validateSettingsInput(req.body);
    if (validation.hasErrors) {
      return sendValidationError(res, validation.errors);
    }

    const d = validation.data;
    const data = {
      library_name: d.libraryName,
      library_email: d.libraryEmail,
      library_phone: d.libraryPhone,
      default_loan_days: d.defaultLoanDays,
      max_books_per_member: d.maxBooksPerMember,
      allow_overdue_borrowing: d.allowOverdueBorrowing ? 1 : 0,
      enable_due_reminders: req.body?.enableDueReminders ? 1 : 0,
      maintenance_mode: d.maintenanceMode ? 1 : 0,
    };

    db.prepare(
      `UPDATE settings SET
        library_name = @library_name,
        library_email = @library_email,
        library_phone = @library_phone,
        default_loan_days = @default_loan_days,
        max_books_per_member = @max_books_per_member,
        allow_overdue_borrowing = @allow_overdue_borrowing,
        enable_due_reminders = @enable_due_reminders,
        maintenance_mode = @maintenance_mode,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = 1`
    ).run(data);

    const updated = db.prepare(SETTINGS_SELECT_SQL).get();

    logAudit(
      req,
      'UPDATE',
      'settings',
      1,
      `تحديث إعدادات المكتبة: ${data.library_name}`
    );

    return res.status(200).json({
      success: true,
      message: 'تم حفظ الإعدادات في قاعدة البيانات بنجاح',
      data: serializeSettings(updated),
    });
  } catch (error) {
    return next(error);
  }
});

/**
 * POST /api/settings/reset
 * استعادة الإعدادات الافتراضية في قاعدة البيانات.
 */
router.post('/reset', requirePermission('can_edit'), (req, res, next) => {
  try {
    db.prepare(
      `UPDATE settings SET
        library_name = @library_name,
        library_email = @library_email,
        library_phone = @library_phone,
        default_loan_days = @default_loan_days,
        max_books_per_member = @max_books_per_member,
        allow_overdue_borrowing = @allow_overdue_borrowing,
        enable_due_reminders = @enable_due_reminders,
        maintenance_mode = @maintenance_mode,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = 1`
    ).run(DEFAULT_SETTINGS);

    const resetRow = db.prepare(SETTINGS_SELECT_SQL).get();

    logAudit(
      req,
      'UPDATE',
      'settings',
      1,
      'استعادة الإعدادات الافتراضية للنظام'
    );

    return res.status(200).json({
      success: true,
      message: 'تمت استعادة الإعدادات الافتراضية بنجاح',
      data: serializeSettings(resetRow),
    });
  } catch (error) {
    return next(error);
  }
});

export default router;
