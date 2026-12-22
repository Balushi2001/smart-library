import { Router } from 'express';
import bcrypt from 'bcryptjs';
import db from '../database.js';
import {
  formatSafeUser,
  parsePermissions,
  requirePermission,
  verifyToken,
} from '../middleware/authMiddleware.js';
import {
  sendValidationError,
  validatePasswordValue,
  validateUserInput,
} from '../utils/validators.js';
import { logAudit } from '../utils/auditLogger.js';

const router = Router();
const VALID_ROLES = ['super_admin', 'admin', 'staff', 'viewer'];
const PERMISSION_KEYS = [
  'can_view',
  'can_create',
  'can_edit',
  'can_delete',
  'can_manage_users',
];

const USER_SELECT_SQL = `
  SELECT
    id,
    full_name,
    username,
    role,
    permissions,
    is_active,
    created_at,
    updated_at
  FROM users
`;

function parsePositiveId(rawId) {
  const id = Number(rawId);
  return Number.isInteger(id) && id > 0 ? id : null;
}

function normalizePermissionsObject(rawPermissions) {
  const parsed = parsePermissions(rawPermissions);
  const normalized = {};
  for (const key of PERMISSION_KEYS) {
    normalized[key] = Boolean(parsed[key]);
  }
  return normalized;
}

function normalizeIsActive(value, defaultValue = 1) {
  if (value === undefined || value === null) {
    return defaultValue;
  }
  return value === true || value === 1 || value === '1' ? 1 : 0;
}

// جميع مسارات إدارة المستخدمين محمية بالتحقق من التوكن وصلاحية إدارة المستخدمين
router.use(verifyToken, requirePermission('can_manage_users'));

/**
 * GET /api/users
 * جلب قائمة جميع المستخدمين مرتبين من الأحدث للأقدم بدون password_hash.
 */
router.get('/', (_req, res, next) => {
  try {
    const rows = db.prepare(`${USER_SELECT_SQL} ORDER BY id DESC`).all();
    const users = rows.map(formatSafeUser);

    return res.status(200).json({
      success: true,
      count: users.length,
      data: users,
    });
  } catch (error) {
    return next(error);
  }
});

/**
 * POST /api/users
 * إضافة مستخدم جديد بعد التحقق من اسم المستخدم وتشفير كلمة المرور.
 */
router.post('/', async (req, res, next) => {
  try {
    const {
      permissions,
      is_active = 1,
    } = req.body ?? {};

    const validation = validateUserInput(req.body, {
      validRoles: VALID_ROLES,
      requirePassword: true,
    });
    if (validation.hasErrors) {
      return sendValidationError(res, validation.errors);
    }

    const {
      full_name: cleanFullName,
      username: cleanUsername,
      password: cleanPassword,
      role: cleanRole,
    } = validation.data;

    if (cleanRole === 'super_admin' && req.user.role !== 'super_admin') {
      return res.status(403).json({
        success: false,
        message: 'إنشاء حساب مدير عام (super_admin) مقتصر على السوبر أدمن فقط',
      });
    }

    const existingUser = db
      .prepare('SELECT id FROM users WHERE LOWER(username) = LOWER(?)')
      .get(cleanUsername);

    if (existingUser) {
      return sendValidationError(res, {
        username: 'اسم المستخدم مسجل مسبقاً، اختر اسماً آخر',
      });
    }

    const passwordHash = await bcrypt.hash(cleanPassword, 10);
    const normalizedPermissions = normalizePermissionsObject(permissions);
    const activeFlag = normalizeIsActive(is_active, 1);

    const result = db
      .prepare(
        `INSERT INTO users (
          full_name,
          username,
          password_hash,
          role,
          permissions,
          is_active
        ) VALUES (?, ?, ?, ?, ?, ?)`
      )
      .run(
        cleanFullName,
        cleanUsername,
        passwordHash,
        cleanRole,
        JSON.stringify(normalizedPermissions),
        activeFlag
      );

    const createdRow = db
      .prepare(`${USER_SELECT_SQL} WHERE id = ?`)
      .get(result.lastInsertRowid);

    logAudit(
      req,
      'CREATE',
      'user',
      createdRow.id,
      `إنشاء مستخدم جديد: ${createdRow.username} (${createdRow.role})`
    );

    return res.status(201).json({
      success: true,
      message: 'تم إنشاء حساب المستخدم بنجاح',
      data: formatSafeUser(createdRow),
    });
  } catch (error) {
    return next(error);
  }
});

/**
 * PUT /api/users/:id
 * تعديل بيانات المستخدم واسم المستخدم والدور والصلاحيات وحالة التفعيل.
 */
router.put('/:id', (req, res, next) => {
  try {
    const userId = parsePositiveId(req.params.id);
    if (!userId) {
      return res.status(400).json({
        success: false,
        message: 'معرف المستخدم غير صالح',
      });
    }

    const targetUser = db
      .prepare(`${USER_SELECT_SQL} WHERE id = ?`)
      .get(userId);

    if (!targetUser) {
      return res.status(404).json({
        success: false,
        message: 'المستخدم المطلوب تعديله غير موجود',
      });
    }

    const { permissions, is_active } = req.body ?? {};

    const validation = validateUserInput(
      {
        ...(req.body ?? {}),
        role:
          typeof req.body?.role === 'string' ? req.body.role : targetUser.role,
      },
      {
        validRoles: VALID_ROLES,
        requirePassword: false,
      }
    );
    if (validation.hasErrors) {
      return sendValidationError(res, validation.errors);
    }

    const {
      full_name: cleanFullName,
      username: cleanUsername,
      role: cleanRole,
    } = validation.data;

    if (
      (targetUser.role === 'super_admin' || cleanRole === 'super_admin') &&
      req.user.role !== 'super_admin'
    ) {
      return res.status(403).json({
        success: false,
        message:
          'تعديل حساب السوبر أدمن أو الترقية إلى هذا الدور مقتصر على السوبر أدمن فقط',
      });
    }

    const duplicateUsername = db
      .prepare(
        'SELECT id FROM users WHERE LOWER(username) = LOWER(?) AND id != ?'
      )
      .get(cleanUsername, userId);

    if (duplicateUsername) {
      return sendValidationError(res, {
        username: 'اسم المستخدم مسجل مسبقاً، اختر اسماً آخر',
      });
    }

    const activeFlag = normalizeIsActive(is_active, targetUser.is_active);

    // منع إيقاف أو تخفيض صلاحية آخر حساب super_admin في النظام
    if (
      targetUser.role === 'super_admin' &&
      (cleanRole !== 'super_admin' || activeFlag === 0)
    ) {
      const { otherActiveSuperAdmins } = db
        .prepare(
          "SELECT COUNT(*) AS otherActiveSuperAdmins FROM users WHERE role = 'super_admin' AND is_active = 1 AND id != ?"
        )
        .get(userId);

      if (otherActiveSuperAdmins === 0) {
        return res.status(400).json({
          success: false,
          message:
            'لا يمكن إيقاف أو تخفيض صلاحية آخر حساب مدير عام (super_admin) في النظام',
        });
      }
    }

    const normalizedPermissions =
      permissions !== undefined
        ? normalizePermissionsObject(permissions)
        : normalizePermissionsObject(targetUser.permissions);

    db.prepare(
      `UPDATE users SET
        full_name = ?,
        username = ?,
        role = ?,
        permissions = ?,
        is_active = ?,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = ?`
    ).run(
      cleanFullName,
      cleanUsername,
      cleanRole,
      JSON.stringify(normalizedPermissions),
      activeFlag,
      userId
    );

    const updatedRow = db
      .prepare(`${USER_SELECT_SQL} WHERE id = ?`)
      .get(userId);

    const permissionsChanged =
      targetUser.permissions !== JSON.stringify(normalizedPermissions);
    const roleOrPermissionsChanged =
      targetUser.role !== cleanRole || permissionsChanged;

    logAudit(
      req,
      roleOrPermissionsChanged ? 'ROLE_CHANGE' : 'UPDATE',
      'user',
      userId,
      roleOrPermissionsChanged
        ? `تحديث دور/صلاحيات ${cleanUsername}: ${targetUser.role} ← ${cleanRole}`
        : `تعديل بيانات المستخدم: ${cleanUsername}`
    );

    return res.status(200).json({
      success: true,
      message: 'تم تحديث بيانات المستخدم بنجاح',
      data: formatSafeUser(updatedRow),
    });
  } catch (error) {
    return next(error);
  }
});

/**
 * PATCH /api/users/:id/password
 * تغيير كلمة المرور وتشفيرها عبر bcrypt.
 */
router.patch('/:id/password', async (req, res, next) => {
  try {
    const userId = parsePositiveId(req.params.id);
    if (!userId) {
      return res.status(400).json({
        success: false,
        message: 'معرف المستخدم غير صالح',
      });
    }

    const targetUser = db
      .prepare('SELECT id, role FROM users WHERE id = ?')
      .get(userId);

    if (!targetUser) {
      return res.status(404).json({
        success: false,
        message: 'المستخدم غير موجود',
      });
    }

    if (
      targetUser.role === 'super_admin' &&
      req.user.role !== 'super_admin'
    ) {
      return res.status(403).json({
        success: false,
        message: 'تغيير كلمة مرور السوبر أدمن مقتصر على السوبر أدمن فقط',
      });
    }

    const { newPassword } = req.body ?? {};
    const cleanNewPassword = typeof newPassword === 'string' ? newPassword : '';

    const passError = validatePasswordValue(cleanNewPassword, 'كلمة المرور الجديدة');
    if (passError) {
      return sendValidationError(res, { newPassword: passError });
    }

    const passwordHash = await bcrypt.hash(cleanNewPassword, 10);

    db.prepare(
      'UPDATE users SET password_hash = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?'
    ).run(passwordHash, userId);

    logAudit(
      req,
      'UPDATE',
      'user',
      userId,
      `تغيير كلمة مرور المستخدم #${userId}`
    );

    return res.status(200).json({
      success: true,
      message: 'تم تغيير كلمة المرور بنجاح',
    });
  } catch (error) {
    return next(error);
  }
});

/**
 * DELETE /api/users/:id
 * حذف مستخدم مع منع حذف super_admin أو حذف المستخدم لحسابه الشخصي.
 */
router.delete('/:id', (req, res, next) => {
  try {
    const userId = parsePositiveId(req.params.id);
    if (!userId) {
      return res.status(400).json({
        success: false,
        message: 'معرف المستخدم غير صالح',
      });
    }

    if (userId === req.user.id) {
      return res.status(400).json({
        success: false,
        message: 'لا يمكنك حذف حسابك الشخصي أثناء تسجيل الدخول',
      });
    }

    const targetUser = db
      .prepare('SELECT id, role FROM users WHERE id = ?')
      .get(userId);

    if (!targetUser) {
      return res.status(404).json({
        success: false,
        message: 'المستخدم المطلوب حذفه غير موجود',
      });
    }

    if (targetUser.role === 'super_admin') {
      return res.status(403).json({
        success: false,
        message: 'لا يمكن حذف حساب المدير العام (super_admin)',
      });
    }

    db.prepare('DELETE FROM users WHERE id = ?').run(userId);

    logAudit(
      req,
      'DELETE',
      'user',
      userId,
      `حذف حساب المستخدم #${userId}`
    );

    return res.status(200).json({
      success: true,
      message: 'تم حذف المستخدم بنجاح',
      id: userId,
    });
  } catch (error) {
    return next(error);
  }
});

export default router;
