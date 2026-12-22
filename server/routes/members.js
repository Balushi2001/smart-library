import { Router } from 'express';
import db from '../database.js';
import {
  requirePermission,
  verifyToken,
} from '../middleware/authMiddleware.js';
import {
  sendValidationError,
  validateMemberInput,
} from '../utils/validators.js';
import { logAudit } from '../utils/auditLogger.js';

const router = Router();
router.use(verifyToken);
const VALID_MEMBER_STATUSES = ['نشط', 'متأخر', 'موقوف'];
const VALID_MEMBERSHIP_TYPES = ['عضو قياسي', 'عضو باحث', 'عضو مميز'];

const MEMBER_SELECT_SQL = `
  SELECT
    m.id,
    m.name,
    COALESCE(m.email, '') AS email,
    COALESCE(m.phone, '') AS phone,
    m.membership_type AS membershipType,
    m.status,
    COUNT(CASE WHEN l.status != 'مرتجعة' THEN 1 END) AS activeLoans
  FROM members m
  LEFT JOIN loans l ON l.member_id = m.id
`;

function parsePositiveId(rawId) {
  const id = Number(rawId);
  return Number.isInteger(id) && id > 0 ? id : null;
}

function getMemberById(memberId) {
  return db
    .prepare(`${MEMBER_SELECT_SQL} WHERE m.id = ? GROUP BY m.id`)
    .get(memberId);
}

/**
 * GET /api/members
 * جلب قائمة المستعيرين مع عدد الإعارات النشطة لكل مستعير.
 */
router.get('/', requirePermission('can_view'), (_req, res, next) => {
  try {
    const members = db
      .prepare(`${MEMBER_SELECT_SQL} GROUP BY m.id ORDER BY m.id ASC`)
      .all();

    return res.status(200).json({
      success: true,
      count: members.length,
      data: members,
    });
  } catch (error) {
    return next(error);
  }
});

/**
 * POST /api/members
 * إضافة مستعير جديد في قاعدة البيانات.
 */
router.post('/', requirePermission('can_create'), (req, res, next) => {
  try {
    const validation = validateMemberInput(req.body, {
      validMembershipTypes: VALID_MEMBERSHIP_TYPES,
      validStatuses: VALID_MEMBER_STATUSES,
    });
    if (validation.hasErrors) {
      return sendValidationError(res, validation.errors);
    }

    const { name, email, phone, membershipType, status } = validation.data;

    if (email) {
      const existingEmail = db
        .prepare('SELECT id FROM members WHERE LOWER(email) = LOWER(?)')
        .get(email);
      if (existingEmail) {
        return sendValidationError(res, {
          email: 'البريد الإلكتروني مستخدم لمستعير آخر بالفعل',
        });
      }
    }

    const result = db
      .prepare(
        'INSERT INTO members (name, email, phone, membership_type, status) VALUES (?, ?, ?, ?, ?)'
      )
      .run(name, email || null, phone || null, membershipType, status);

    const createdMember = getMemberById(result.lastInsertRowid);

    logAudit(
      req,
      'CREATE',
      'member',
      createdMember.id,
      `إضافة مستعير: ${createdMember.name}`
    );

    return res.status(201).json({
      success: true,
      message: 'تمت إضافة المستعير بنجاح',
      data: createdMember,
    });
  } catch (error) {
    return next(error);
  }
});

/**
 * PUT /api/members/:id
 * تعديل بيانات مستعير موجود في قاعدة البيانات.
 */
router.put('/:id', requirePermission('can_edit'), (req, res, next) => {
  try {
    const memberId = parsePositiveId(req.params.id);
    if (!memberId) {
      return res.status(400).json({
        success: false,
        message: 'معرف المستعير غير صالح',
      });
    }

    const existing = db
      .prepare('SELECT id FROM members WHERE id = ?')
      .get(memberId);
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'المستعير المطلوب تعديله غير موجود',
      });
    }

    const validation = validateMemberInput(req.body, {
      validMembershipTypes: VALID_MEMBERSHIP_TYPES,
      validStatuses: VALID_MEMBER_STATUSES,
    });
    if (validation.hasErrors) {
      return sendValidationError(res, validation.errors);
    }

    const { name, email, phone, membershipType, status } = validation.data;

    if (email) {
      const duplicateEmail = db
        .prepare(
          'SELECT id FROM members WHERE LOWER(email) = LOWER(?) AND id != ?'
        )
        .get(email, memberId);
      if (duplicateEmail) {
        return sendValidationError(res, {
          email: 'البريد الإلكتروني مستخدم لمستعير آخر بالفعل',
        });
      }
    }

    db.prepare(
      'UPDATE members SET name = ?, email = ?, phone = ?, membership_type = ?, status = ? WHERE id = ?'
    ).run(name, email || null, phone || null, membershipType, status, memberId);

    const updatedMember = getMemberById(memberId);

    logAudit(
      req,
      'UPDATE',
      'member',
      memberId,
      `تعديل مستعير: ${updatedMember.name} (${updatedMember.status})`
    );

    return res.status(200).json({
      success: true,
      message: 'تم تعديل بيانات المستعير بنجاح',
      data: updatedMember,
    });
  } catch (error) {
    return next(error);
  }
});

/**
 * DELETE /api/members/:id
 * حذف مستعير من قاعدة البيانات، مع إرجاع كتبه المعارة إلى "متاح" للحفاظ على تناسق البيانات.
 */
router.delete('/:id', requirePermission('can_delete'), (req, res, next) => {
  try {
    const memberId = parsePositiveId(req.params.id);
    if (!memberId) {
      return res.status(400).json({
        success: false,
        message: 'معرف المستعير غير صالح',
      });
    }

    const deleteMemberTx = db.transaction(() => {
      const existing = db
        .prepare('SELECT id FROM members WHERE id = ?')
        .get(memberId);

      if (!existing) {
        const err = new Error('المستعير المطلوب حذفه غير موجود');
        err.statusCode = 404;
        throw err;
      }

      const activeLoans = db
        .prepare(
          "SELECT book_id FROM loans WHERE member_id = ? AND status != 'مرتجعة'"
        )
        .all(memberId);

      if (activeLoans.length > 0) {
        const markAvailable = db.prepare(
          "UPDATE books SET status = 'متاح' WHERE id = ?"
        );
        for (const loan of activeLoans) {
          markAvailable.run(loan.book_id);
        }
      }

      db.prepare('DELETE FROM members WHERE id = ?').run(memberId);
    });

    deleteMemberTx();

    logAudit(
      req,
      'DELETE',
      'member',
      memberId,
      `حذف المستعير رقم #${memberId}`
    );

    return res.status(200).json({
      success: true,
      message: 'تم حذف المستعير بنجاح',
      id: memberId,
    });
  } catch (error) {
    return next(error);
  }
});

export default router;
