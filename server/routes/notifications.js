import { Router } from 'express';
import db from '../database.js';
import { verifyToken } from '../middleware/authMiddleware.js';

const router = Router();
router.use(verifyToken);

function parsePositiveId(rawId) {
  const id = Number(rawId);
  return Number.isInteger(id) && id > 0 ? id : null;
}

function serializeNotification(row) {
  return {
    id: row.id,
    userId: row.user_id ?? null,
    title: row.title,
    message: row.message,
    type: row.type,
    isRead: Boolean(row.is_read),
    createdAt: row.created_at,
  };
}

function getUnreadCountForUser(userId) {
  const row = db
    .prepare(
      `SELECT COUNT(*) AS unreadCount
       FROM notifications
       WHERE (user_id = ? OR user_id IS NULL) AND is_read = 0`
    )
    .get(userId);
  return row?.unreadCount ?? 0;
}

/**
 * GET /api/notifications
 * جلب أحدث 20 إشعاراً للمستخدم الحالي + عدد غير المقروءة.
 */
router.get('/', (req, res, next) => {
  try {
    const rows = db
      .prepare(
        `SELECT id, user_id, title, message, type, is_read, created_at
         FROM notifications
         WHERE user_id = ? OR user_id IS NULL
         ORDER BY id DESC
         LIMIT 20`
      )
      .all(req.user.id);

    const unreadCount = getUnreadCountForUser(req.user.id);

    return res.status(200).json({
      success: true,
      data: rows.map(serializeNotification),
      unreadCount,
    });
  } catch (error) {
    return next(error);
  }
});

/**
 * PATCH /api/notifications/read-all
 * تحديد جميع الإشعارات المتاحة للمستخدم الحالي كمقروءة.
 */
router.patch('/read-all', (req, res, next) => {
  try {
    const result = db
      .prepare(
        `UPDATE notifications
         SET is_read = 1
         WHERE (user_id = ? OR user_id IS NULL) AND is_read = 0`
      )
      .run(req.user.id);

    return res.status(200).json({
      success: true,
      message: 'تم تحديد جميع الإشعارات كمقروءة',
      updatedCount: result.changes,
      unreadCount: 0,
    });
  } catch (error) {
    return next(error);
  }
});

/**
 * PATCH /api/notifications/:id/read
 * تحديد إشعار واحد كمقروء.
 */
router.patch('/:id/read', (req, res, next) => {
  try {
    const notificationId = parsePositiveId(req.params.id);
    if (!notificationId) {
      return res.status(400).json({
        success: false,
        message: 'معرف الإشعار غير صالح',
      });
    }

    const existing = db
      .prepare(
        `SELECT id, user_id, title, message, type, is_read, created_at
         FROM notifications
         WHERE id = ? AND (user_id = ? OR user_id IS NULL)`
      )
      .get(notificationId, req.user.id);

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'الإشعار المطلوب غير موجود',
      });
    }

    if (!existing.is_read) {
      db.prepare('UPDATE notifications SET is_read = 1 WHERE id = ?').run(
        notificationId
      );
    }

    const updated = db
      .prepare(
        `SELECT id, user_id, title, message, type, is_read, created_at
         FROM notifications
         WHERE id = ?`
      )
      .get(notificationId);

    const unreadCount = getUnreadCountForUser(req.user.id);

    return res.status(200).json({
      success: true,
      message: 'تم تحديد الإشعار كمقروء',
      data: serializeNotification(updated),
      unreadCount,
    });
  } catch (error) {
    return next(error);
  }
});

export default router;
