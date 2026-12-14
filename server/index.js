import express from 'express';
import cors from 'cors';
import booksRouter from './routes/books.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

const app = express();
const PORT = Number(process.env.PORT) || 5000;

// تفعيل CORS للسماح لواجهة React (مثل Vite على المنفذ 5173) بالاتصال بالخادم
app.use(
  cors({
    origin: process.env.CORS_ORIGIN || '*',
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  })
);

app.use(express.json());

// مسار فحص حالة الخادم
app.get('/api/health', (_req, res) => {
  res.status(200).json({
    success: true,
    message: 'خادم المكتبة الذكية يعمل بشكل سليم',
  });
});

// مسارات الكتب
app.use('/api/books', booksRouter);

// معالجة المسارات غير المعروفة والأخطاء العامة
app.use(notFoundHandler);
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`Smart Library API running at http://localhost:${PORT}`);
});
