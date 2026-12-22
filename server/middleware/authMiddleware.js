import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import db from '../database.js';

const DEFAULT_PERMISSIONS = {
  can_view: false,
  can_create: false,
  can_edit: false,
  can_delete: false,
  can_manage_users: false,
};

const DEV_JWT_FALLBACK =
  'smart_library_fallback_dev_secret_please_set_env_in_production';
let ephemeralProdSecret = '';

export function getJwtSecret() {
  const configured =
    process.env.JWT_SECRET?.trim() || process.env.SESSION_SECRET?.trim();
  if (configured) {
    return configured;
  }

  if (process.env.NODE_ENV === 'production') {
    if (!ephemeralProdSecret) {
      ephemeralProdSecret = crypto.randomBytes(32).toString('hex');
      console.warn(
        '[Security Warning] JWT_SECRET / SESSION_SECRET is not set in production; using an ephemeral per-process secret.'
      );
    }
    return ephemeralProdSecret;
  }

  return DEV_JWT_FALLBACK;
}

export function parsePermissions(rawPermissions) {
  if (rawPermissions && typeof rawPermissions === 'object') {
    return { ...DEFAULT_PERMISSIONS, ...rawPermissions };
  }

  if (typeof rawPermissions === 'string') {
    try {
      const parsed = JSON.parse(rawPermissions);
      if (parsed && typeof parsed === 'object') {
        return { ...DEFAULT_PERMISSIONS, ...parsed };
      }
    } catch {
      return { ...DEFAULT_PERMISSIONS };
    }
  }

  return { ...DEFAULT_PERMISSIONS };
}

export function formatSafeUser(userRow) {
  return {
    id: userRow.id,
    full_name: userRow.full_name,
    username: userRow.username,
    role: userRow.role,
    permissions: parsePermissions(userRow.permissions),
    is_active: Boolean(userRow.is_active),
    created_at: userRow.created_at,
    updated_at: userRow.updated_at,
  };
}

/**
 * التحقق من توكن JWT في الهيدر Authorization وجلب أحدث بيانات المستخدم من SQLite.
 */
export function verifyToken(req, res, next) {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || typeof authHeader !== 'string') {
      return res.status(401).json({
        success: false,
        message: 'يرجى تسجيل الدخول للمتابعة (التوكن غير مرفق)',
      });
    }

    const parts = authHeader.trim().split(/\s+/);
    if (parts.length !== 2 || parts[0].toLowerCase() !== 'bearer' || !parts[1]) {
      return res.status(401).json({
        success: false,
        message: 'صيغة التوكن غير صالحة، يجب استخدام Bearer <token>',
      });
    }

    const token = parts[1];
    let decoded;

    try {
      decoded = jwt.verify(token, getJwtSecret());
    } catch (jwtErr) {
      const isExpired = jwtErr.name === 'TokenExpiredError';
      return res.status(401).json({
        success: false,
        message: isExpired
          ? 'انتهت صلاحية الجلسة، يرجى تسجيل الدخول مرة أخرى'
          : 'رمز التحقق غير صالح',
      });
    }

    const userId = Number(decoded?.id);
    if (!Number.isInteger(userId) || userId <= 0) {
      return res.status(401).json({
        success: false,
        message: 'بيانات التوكن غير صالحة',
      });
    }

    const user = db
      .prepare(
        `SELECT
          id,
          full_name,
          username,
          role,
          permissions,
          is_active,
          created_at,
          updated_at
        FROM users
        WHERE id = ?`
      )
      .get(userId);

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'حساب المستخدم غير موجود',
      });
    }

    if (!(Boolean(user.is_active) === true || user.is_active === 1)) {
      return res.status(403).json({
        success: false,
        message: 'هذا الحساب موقوف حالياً، يرجى مراجعة مدير النظام',
      });
    }

    const safeUser = formatSafeUser(user);
    req.user = {
      id: safeUser.id,
      full_name: safeUser.full_name,
      username: safeUser.username,
      role: safeUser.role,
      permissions: safeUser.permissions,
      is_active: safeUser.is_active,
    };

    return next();
  } catch (error) {
    return next(error);
  }
}

/**
 * التحقق من امتلاك المستخدم للصلاحية المطلوبة أو كونه super_admin.
 */
export function requirePermission(permissionKey) {
  return (req, res, next) => {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          message: 'غير مصرح بالوصول، يرجى تسجيل الدخول أولاً',
        });
      }

      const isSuperAdmin = req.user.role === 'super_admin';
      const hasPermission = Boolean(req.user.permissions?.[permissionKey]);

      if (!isSuperAdmin && !hasPermission) {
        return res.status(403).json({
          success: false,
          message: `عذراً، لا تملك الصلاحية المطلوبة (${permissionKey}) لتنفيذ هذا الإجراء`,
        });
      }

      return next();
    } catch (error) {
      return next(error);
    }
  };
}

/**
 * قصر الوصول على المدير العام للنظام (super_admin) فقط.
 */
export function requireSuperAdmin(req, res, next) {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: 'غير مصرح بالوصول، يرجى تسجيل الدخول أولاً',
    });
  }

  if (req.user.role !== 'super_admin') {
    return res.status(403).json({
      success: false,
      message: 'هذا الإجراء متاح للمدير العام (super_admin) فقط',
    });
  }

  return next();
}
