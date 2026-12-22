import { Router } from 'express';
import db from '../database.js';
import {
  requirePermission,
  verifyToken,
} from '../middleware/authMiddleware.js';
import { VALID_AUDIT_ACTIONS } from '../utils/auditLogger.js';

const router = Router();
router.use(verifyToken, requirePermission('can_manage_users'));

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

/**
 * GET /api/audit-logs
 * جلب سجلات التدقيق للمدير مع دعم البحث والترقيم والتصفية بنوع العملية.
 */
router.get('/', (req, res, next) => {
  try {
    const { search, action, page, limit } = req.query;
    const cleanAction = typeof action === 'string' ? action.trim().toUpperCase() : '';

    if (
      cleanAction &&
      cleanAction !== 'ALL' &&
      !VALID_AUDIT_ACTIONS.includes(cleanAction)
    ) {
      return res.status(400).json({
        success: false,
        message: 'نوع العملية غير صالح في فلتر سجل النشاط',
      });
    }

    const conditions = [];
    const params = [];

    if (cleanAction && cleanAction !== 'ALL') {
      conditions.push('action = ?');
      params.push(cleanAction);
    }

    const cleanSearch = typeof search === 'string' ? search.trim() : '';
    if (cleanSearch) {
      const likeTerm = `%${cleanSearch.toLowerCase()}%`;
      conditions.push(
        "(LOWER(username) LIKE ? OR LOWER(entity_type) LIKE ? OR LOWER(COALESCE(entity_id, '')) LIKE ? OR LOWER(details) LIKE ? OR LOWER(action) LIKE ?)"
      );
      params.push(likeTerm, likeTerm, likeTerm, likeTerm, likeTerm);
    }

    const whereClause =
      conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const parsedLimit = parsePositiveInt(limit, 15, 100);
    const requestedPage = parsePositiveInt(page, 1);

    const countRow = db
      .prepare(`SELECT COUNT(*) AS totalCount FROM audit_logs ${whereClause}`)
      .get(...params);
    const totalCount = countRow?.totalCount ?? 0;
    const totalPages =
      totalCount === 0 ? 0 : Math.ceil(totalCount / parsedLimit);
    const currentPage =
      totalCount === 0 ? 1 : Math.min(requestedPage, totalPages);
    const offset = (currentPage - 1) * parsedLimit;

    const logs = db
      .prepare(
        `SELECT
          id,
          user_id AS userId,
          username,
          action,
          entity_type AS entityType,
          entity_id AS entityId,
          details,
          created_at AS createdAt
        FROM audit_logs
        ${whereClause}
        ORDER BY id DESC
        LIMIT ? OFFSET ?`
      )
      .all(...params, parsedLimit, offset);

    return res.status(200).json({
      success: true,
      data: logs,
      totalCount,
      totalPages,
      currentPage,
      limit: parsedLimit,
    });
  } catch (error) {
    return next(error);
  }
});

export default router;
