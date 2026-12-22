import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import multer from 'multer';
import { VALIDATION_SUMMARY_MESSAGE } from '../utils/validators.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const rawUploadsDir = process.env.UPLOADS_DIR?.trim();
export const UPLOADS_DIR = rawUploadsDir
  ? path.isAbsolute(rawUploadsDir)
    ? rawUploadsDir
    : path.resolve(__dirname, '..', '..', rawUploadsDir)
  : path.resolve(__dirname, '..', 'uploads');
export const MAX_UPLOAD_SIZE_BYTES = 5 * 1024 * 1024; // 5MB

const ALLOWED_EXTENSION_BY_MIME = {
  'image/png': '.png',
  'image/jpeg': '.jpg',
  'application/pdf': '.pdf',
};

const ALLOWED_EXTENSIONS = new Set(['.png', '.jpg', '.jpeg', '.pdf']);

export function ensureUploadsDir() {
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
}

ensureUploadsDir();

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    ensureUploadsDir();
    cb(null, UPLOADS_DIR);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const safeExt = ALLOWED_EXTENSIONS.has(ext)
      ? ext
      : ALLOWED_EXTENSION_BY_MIME[file.mimetype] || '.bin';
    const uniqueSuffix = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}`;
    cb(null, `${uniqueSuffix}${safeExt}`);
  },
});

function fileFilter(_req, file, cb) {
  const ext = path.extname(file.originalname || '').toLowerCase();
  const mimeAllowed = Object.hasOwn(ALLOWED_EXTENSION_BY_MIME, file.mimetype);
  const extAllowed = ALLOWED_EXTENSIONS.has(ext);

  if (!mimeAllowed || !extAllowed) {
    const err = new Error(
      'نوع الملف غير مدعوم. يُسمح فقط بملفات PNG وJPG وJPEG وPDF'
    );
    err.code = 'INVALID_FILE_TYPE';
    return cb(err);
  }

  return cb(null, true);
}

const uploadSingleBookAttachment = multer({
  storage,
  limits: {
    fileSize: MAX_UPLOAD_SIZE_BYTES,
  },
  fileFilter,
}).single('attachment');

/**
 * معالج رفع مرفق الكتاب مع ترجمة أخطاء الحجم والنوع إلى استجابة 400 منظمة.
 */
export function handleBookUpload(req, res, next) {
  if (!req.is('multipart/form-data')) {
    return next();
  }

  return uploadSingleBookAttachment(req, res, (err) => {
    if (!err) {
      return next();
    }

    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({
          success: false,
          message: VALIDATION_SUMMARY_MESSAGE,
          errors: {
            attachment: 'حجم الملف يتجاوز الحد الأقصى المسموح (5 ميجابايت)',
          },
        });
      }

      return res.status(400).json({
        success: false,
        message: VALIDATION_SUMMARY_MESSAGE,
        errors: {
          attachment: 'تعذر معالجة الملف المرفوع، تحقق من صحة الملف وأعد المحاولة',
        },
      });
    }

    if (err.code === 'INVALID_FILE_TYPE') {
      return res.status(400).json({
        success: false,
        message: VALIDATION_SUMMARY_MESSAGE,
        errors: {
          attachment: err.message,
        },
      });
    }

    return next(err);
  });
}

export function isUploadedImagePath(filePath) {
  if (typeof filePath !== 'string') return false;
  const lower = filePath.trim().toLowerCase();
  return (
    lower.endsWith('.png') ||
    lower.endsWith('.jpg') ||
    lower.endsWith('.jpeg')
  );
}

export function cleanupTempUploadedFile(reqFile) {
  if (!reqFile?.path) return;
  try {
    if (fs.existsSync(reqFile.path)) {
      fs.unlinkSync(reqFile.path);
    }
  } catch {
    // تجاهل أخطاء تنظيف الملفات المؤقتة
  }
}

export function deleteUploadedFile(filePath) {
  if (typeof filePath !== 'string') return false;
  const clean = filePath.trim();
  if (!/^\/uploads\/[^\\/]+$/.test(clean)) return false;

  const safeFilename = path.basename(clean);
  if (!safeFilename || safeFilename === '.' || safeFilename === '..') {
    return false;
  }

  const resolvedTarget = path.resolve(UPLOADS_DIR, safeFilename);
  if (!resolvedTarget.startsWith(UPLOADS_DIR + path.sep)) return false;

  try {
    if (!fs.existsSync(resolvedTarget)) {
      return false;
    }

    const stat = fs.lstatSync(resolvedTarget);
    if (!stat.isFile() || stat.isSymbolicLink()) {
      return false;
    }

    const realUploadsDir = fs.realpathSync(UPLOADS_DIR);
    const realTarget = fs.realpathSync(resolvedTarget);
    if (!realTarget.startsWith(realUploadsDir + path.sep)) {
      return false;
    }

    fs.unlinkSync(realTarget);
    return true;
  } catch (err) {
    console.warn('[Upload Cleanup Warning]:', err.message);
    return false;
  }
}
