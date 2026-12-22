import db from '../database.js';

export const VALID_AUDIT_ACTIONS = [
  'CREATE',
  'UPDATE',
  'DELETE',
  'LOGIN',
  'ROLE_CHANGE',
];

/**
 * توثيق العمليات الحساسة داخل جدول audit_logs في SQLite.
 */
export function logAudit(
  req,
  action,
  entityType,
  entityId = null,
  details = ''
) {
  if (!VALID_AUDIT_ACTIONS.includes(action)) {
    return null;
  }

  const cleanEntityType =
    typeof entityType === 'string' && entityType.trim()
      ? entityType.trim()
      : 'system';

  const cleanEntityId =
    entityId !== null && entityId !== undefined && String(entityId).trim() !== ''
      ? String(entityId).trim()
      : null;

  const cleanDetails =
    typeof details === 'string'
      ? details.trim()
      : details
        ? JSON.stringify(details)
        : '';

  const actorId =
    Number.isInteger(Number(req?.user?.id)) && Number(req.user.id) > 0
      ? Number(req.user.id)
      : null;
  const actorUsername =
    typeof req?.user?.username === 'string' && req.user.username.trim()
      ? req.user.username.trim()
      : 'system';

  try {
    const createdAtIso = new Date().toISOString();
    const result = db
      .prepare(
        `INSERT INTO audit_logs (
          user_id,
          username,
          action,
          entity_type,
          entity_id,
          details,
          created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        actorId,
        actorUsername,
        action,
        cleanEntityType,
        cleanEntityId,
        cleanDetails,
        createdAtIso
      );

    return result.lastInsertRowid;
  } catch (err) {
    console.error('[Audit Log Error]:', err.message);
    return null;
  }
}
