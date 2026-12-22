/**
 * معالجة المسارات غير الموجودة (404)
 */
export function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    message: `المسار المطلوب غير موجود: ${req.originalUrl}`,
  });
}

/**
 * المعالج المركزي للأخطاء الأساسية في الخادم
 */
export function errorHandler(err, _req, res, _next) {
  // معالجة أخطاء تنسيق JSON غير الصالح في جسم الطلب
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({
      success: false,
      message: 'صيغة بيانات JSON المرسلة غير صالحة',
    });
  }

  const statusCode = err.statusCode || 500;
  const message =
    statusCode === 500
      ? 'حدث خطأ داخلي غير متوقع في الخادم'
      : err.message || 'تعذر تنفيذ الطلب';

  if (statusCode >= 500) {
    console.error('[Server Error]:', err);
  }

  const payload = {
    success: false,
    message,
  };

  if (err.fieldErrors && typeof err.fieldErrors === 'object') {
    payload.errors = err.fieldErrors;
  }

  return res.status(statusCode).json(payload);
}
