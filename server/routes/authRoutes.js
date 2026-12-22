import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import db from '../database.js';
import {
  formatSafeUser,
  getJwtSecret,
  verifyToken,
} from '../middleware/authMiddleware.js';
import {
  sendValidationError,
  trimString,
  validatePasswordValue,
  validateTextLength,
  validateUsernameValue,
} from '../utils/validators.js';
import { logAudit } from '../utils/auditLogger.js';

const router = Router();

/**
 * POST /api/auth/login
 * التحقق من اسم المستخدم وكلمة المرور وإرجاع توكن JWT صالح لمدة 12 ساعة.
 */
router.post('/login', async (req, res, next) => {
  try {
    const { username, password } = req.body ?? {};
    const cleanUsername = typeof username === 'string' ? username.trim() : '';
    const cleanPassword = typeof password === 'string' ? password : '';

    if (!cleanUsername || !cleanPassword) {
      return res.status(400).json({
        success: false,
        message: 'يرجى إدخال اسم المستخدم وكلمة المرور',
      });
    }

    const user = db
      .prepare(
        `SELECT
          id,
          full_name,
          username,
          password_hash,
          role,
          permissions,
          is_active,
          created_at,
          updated_at
        FROM users
        WHERE username = ?`
      )
      .get(cleanUsername);

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'اسم المستخدم أو كلمة المرور غير صحيحة',
      });
    }

    const isPasswordValid = await bcrypt.compare(
      cleanPassword,
      user.password_hash
    );

    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: 'اسم المستخدم أو كلمة المرور غير صحيحة',
      });
    }

    if (!user.is_active) {
      return res.status(403).json({
        success: false,
        message: 'هذا الحساب موقوف حالياً، يرجى مراجعة مدير النظام',
      });
    }

    const token = jwt.sign(
      {
        id: user.id,
        username: user.username,
        role: user.role,
      },
      getJwtSecret(),
      { expiresIn: '12h' }
    );

    logAudit(
      { ...req, user },
      'LOGIN',
      'auth',
      user.id,
      `تسجيل دخول ناجح للمستخدم (${user.role})`
    );

    return res.status(200).json({
      success: true,
      message: 'تم تسجيل الدخول بنجاح',
      token,
      user: formatSafeUser(user),
    });
  } catch (error) {
    return next(error);
  }
});

/**
 * GET /api/auth/me
 * جلب بيانات المستخدم الحالي وصلاحياته المحدثة من قاعدة البيانات.
 */
router.get('/me', verifyToken, (req, res, next) => {
  try {
    return res.status(200).json({
      success: true,
      user: req.user,
    });
  } catch (error) {
    return next(error);
  }
});

/**
 * PATCH /api/auth/profile
 * تحديث بيانات الحساب الشخصي للمستخدم المسجل حالياً (الاسم، اسم المستخدم، وكلمة المرور).
 */
router.patch('/profile', verifyToken, async (req, res, next) => {
  try {
    const { full_name, username, currentPassword, newPassword } =
      req.body ?? {};

    const cleanFullName = trimString(full_name);
    const cleanUsername = trimString(username);
    const cleanCurrentPassword =
      typeof currentPassword === 'string' ? currentPassword : '';
    const cleanNewPassword =
      typeof newPassword === 'string' ? newPassword : '';

    const errors = {};
    const fullNameErr = validateTextLength(cleanFullName, 'الاسم الكامل', {
      min: 2,
      max: 100,
    });
    if (fullNameErr) errors.full_name = fullNameErr;

    const usernameErr = validateUsernameValue(cleanUsername);
    if (usernameErr) errors.username = usernameErr;

    if (Object.keys(errors).length > 0) {
      return sendValidationError(res, errors);
    }

    const duplicateUsername = db
      .prepare(
        'SELECT id FROM users WHERE LOWER(username) = LOWER(?) AND id != ?'
      )
      .get(cleanUsername, req.user.id);

    if (duplicateUsername) {
      return sendValidationError(res, {
        username: 'اسم المستخدم مسجل مسبقاً، اختر اسماً آخر',
      });
    }

    const userRow = db
      .prepare('SELECT id, password_hash FROM users WHERE id = ?')
      .get(req.user.id);

    if (!userRow) {
      return res.status(404).json({
        success: false,
        message: 'حساب المستخدم غير موجود',
      });
    }

    let nextPasswordHash = userRow.password_hash;

    if (cleanNewPassword) {
      if (!cleanCurrentPassword) {
        return sendValidationError(res, {
          currentPassword: 'يرجى إدخال كلمة المرور الحالية لتأكيد تغيير كلمة المرور',
        });
      }

      const isCurrentValid = await bcrypt.compare(
        cleanCurrentPassword,
        userRow.password_hash
      );

      if (!isCurrentValid) {
        return sendValidationError(res, {
          currentPassword: 'كلمة المرور الحالية غير صحيحة',
        });
      }

      const passErr = validatePasswordValue(cleanNewPassword, 'كلمة المرور الجديدة');
      if (passErr) {
        return sendValidationError(res, {
          newPassword: passErr,
        });
      }

      nextPasswordHash = await bcrypt.hash(cleanNewPassword, 10);
    }

    db.prepare(
      `UPDATE users SET
        full_name = ?,
        username = ?,
        password_hash = ?,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = ?`
    ).run(cleanFullName, cleanUsername, nextPasswordHash, req.user.id);

    const updatedRow = db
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
      .get(req.user.id);

    return res.status(200).json({
      success: true,
      message: 'تم تحديث بيانات حسابك الشخصي بنجاح',
      user: formatSafeUser(updatedRow),
    });
  } catch (error) {
    return next(error);
  }
});

export default router;
