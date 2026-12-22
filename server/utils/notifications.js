import db from '../database.js';

export const VALID_NOTIFICATION_TYPES = ['info', 'warning', 'success', 'danger'];

/**
 * إنشاء إشعار داخلي جديد وحفظه في SQLite (يقبل userId = null للإشعارات العامة).
 */
export function createNotification({
  userId = null,
  title,
  message,
  type = 'info',
} = {}) {
  const cleanTitle = typeof title === 'string' ? title.trim() : '';
  const cleanMessage = typeof message === 'string' ? message.trim() : '';

  if (!cleanTitle || !cleanMessage) {
    return null;
  }

  const safeType = VALID_NOTIFICATION_TYPES.includes(type) ? type : 'info';
  const parsedUserId =
    Number.isInteger(Number(userId)) && Number(userId) > 0
      ? Number(userId)
      : null;

  try {
    const createdAtIso = new Date().toISOString();
    const result = db
      .prepare(
        `INSERT INTO notifications (user_id, title, message, type, is_read, created_at)
         VALUES (?, ?, ?, ?, 0, ?)`
      )
      .run(parsedUserId, cleanTitle, cleanMessage, safeType, createdAtIso);

    return db
      .prepare(
        `SELECT id, user_id, title, message, type, is_read, created_at
         FROM notifications
         WHERE id = ?`
      )
      .get(result.lastInsertRowid);
  } catch (err) {
    console.error('[Notification Error]:', err.message);
    return null;
  }
}
