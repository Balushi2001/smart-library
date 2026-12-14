import { Router } from 'express';
import { BOOKS } from '../data/books.js';

const router = Router();

/**
 * GET /api/books
 * يرجع قائمة الكتب التجريبية بصيغة JSON، مع دعم التصفية الاختيارية حسب الحالة.
 */
router.get('/', (req, res, next) => {
  try {
    const { status } = req.query;

    if (!Array.isArray(BOOKS)) {
      const error = new Error('تعذر تحميل بيانات الكتب التجريبية');
      error.statusCode = 500;
      throw error;
    }

    const validStatuses = ['متاح', 'معار'];
    if (status && !validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'قيمة حالة الكتاب غير صالحة. القيم المسموحة: متاح، معار',
      });
    }

    const filteredBooks = status
      ? BOOKS.filter((book) => book.status === status)
      : BOOKS;

    return res.status(200).json({
      success: true,
      count: filteredBooks.length,
      data: filteredBooks,
    });
  } catch (error) {
    return next(error);
  }
});

export default router;
