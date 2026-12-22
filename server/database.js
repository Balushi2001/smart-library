import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Database from 'better-sqlite3';
import bcrypt from 'bcryptjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ENV_CANDIDATES = [
  path.resolve(__dirname, '..', '.env'),
  path.join(__dirname, '.env'),
];

for (const envFile of ENV_CANDIDATES) {
  if (fs.existsSync(envFile) && typeof process.loadEnvFile === 'function') {
    try {
      process.loadEnvFile(envFile);
    } catch {
      // تجاهل أي خطأ عند قراءة .env والاعتماد على المتغيرات البيئية
    }
  }
}

function resolveDatabasePath() {
  const raw =
    process.env.DATABASE_PATH?.trim() ||
    process.env.DATABASE_URL?.trim() ||
    '';

  if (!raw) {
    return path.join(__dirname, 'library.db');
  }
  if (raw.startsWith('file://')) {
    return fileURLToPath(raw);
  }
  if (raw.startsWith('file:')) {
    const stripped = raw.slice('file:'.length);
    return path.isAbsolute(stripped)
      ? stripped
      : path.resolve(__dirname, '..', stripped);
  }
  return path.isAbsolute(raw) ? raw : path.resolve(__dirname, '..', raw);
}

export const DB_PATH = resolveDatabasePath();
fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
const db = new Database(DB_PATH);

db.pragma('foreign_keys = ON');
db.pragma('journal_mode = WAL');

export function pickCoverByCategory(category = '') {
  const clean = String(category);
  if (clean.includes('تاريخ') || clean.includes('اجتماع')) {
    return '/covers/cover-history.svg';
  }
  if (clean.includes('تراجم') || clean.includes('سير')) {
    return '/covers/cover-biography.svg';
  }
  if (clean.includes('أدب') || clean.includes('شعر') || clean.includes('رواية')) {
    return '/covers/cover-literature.svg';
  }
  if (clean.includes('برمج') || clean.includes('حاسوب')) {
    return '/covers/cover-software.svg';
  }
  if (clean.includes('ذكاء') || clean.includes('تقن') || clean.includes('بيانات')) {
    return '/covers/cover-ai.svg';
  }
  return '/covers/cover-default.svg';
}

const SEED_BOOKS = [
  {
    title: 'مقدمة ابن خلدون',
    author: 'عبد الرحمن بن خلدون',
    category: 'التاريخ والاجتماع',
    status: 'متاح',
    cover_image: '/covers/cover-history.svg',
  },
  {
    title: 'عبقرية عمر',
    author: 'عباس محمود العقاد',
    category: 'التراجم والسير',
    status: 'معار',
    cover_image: '/covers/cover-biography.svg',
  },
  {
    title: 'الأيام',
    author: 'طه حسين',
    category: 'الأدب العربي',
    status: 'متاح',
    cover_image: '/covers/cover-literature.svg',
  },
  {
    title: 'أساسيات هندسة البرمجيات',
    author: 'د. أحمد الشريف',
    category: 'علوم الحاسوب',
    status: 'معار',
    cover_image: '/covers/cover-software.svg',
  },
];

const SEED_MEMBERS = [
  {
    name: 'خالد بن عبد الله السالم',
    email: 'khaled@smartlibrary.local',
    phone: '0501234567',
    membership_type: 'عضو مميز',
    status: 'نشط',
  },
  {
    name: 'نورة محمد العتيبي',
    email: 'noura@smartlibrary.local',
    phone: '0552345678',
    membership_type: 'عضو باحث',
    status: 'نشط',
  },
  {
    name: 'فيصل راشد الدوسري',
    email: 'faisal@smartlibrary.local',
    phone: '0543456789',
    membership_type: 'عضو قياسي',
    status: 'نشط',
  },
];

export const DEFAULT_SETTINGS = {
  library_name: 'المكتبة الذكية المركزية',
  library_email: 'info@smartlibrary.local',
  library_phone: '0112345678',
  default_loan_days: 14,
  max_books_per_member: 5,
  allow_overdue_borrowing: 0,
  enable_due_reminders: 1,
  maintenance_mode: 0,
};

function formatDateOffset(daysOffset) {
  const date = new Date();
  date.setDate(date.getDate() + daysOffset);
  return date.toISOString().slice(0, 10);
}

/**
 * إنشاء جداول قاعدة البيانات وإدخال البيانات الأولية إذا كانت الجداول فارغة.
 */
export function initializeDatabase() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS books (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      author TEXT NOT NULL,
      category TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'متاح' CHECK (status IN ('متاح', 'معار')),
      cover_image TEXT NOT NULL DEFAULT '/covers/cover-default.svg',
      file_path TEXT NOT NULL DEFAULT '',
      is_deleted INTEGER NOT NULL DEFAULT 0,
      deleted_at DATETIME,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS members (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT UNIQUE,
      phone TEXT,
      membership_type TEXT NOT NULL DEFAULT 'قياسي',
      status TEXT NOT NULL DEFAULT 'نشط' CHECK (status IN ('نشط', 'متأخر', 'موقوف')),
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS loans (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      book_id INTEGER NOT NULL,
      member_id INTEGER NOT NULL,
      loan_date TEXT NOT NULL DEFAULT CURRENT_DATE,
      due_date TEXT NOT NULL,
      return_date TEXT,
      status TEXT NOT NULL DEFAULT 'جارية' CHECK (status IN ('جارية', 'مستحقة', 'مرتجعة')),
      FOREIGN KEY (book_id) REFERENCES books(id) ON DELETE CASCADE,
      FOREIGN KEY (member_id) REFERENCES members(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS settings (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      library_name TEXT NOT NULL,
      library_email TEXT NOT NULL,
      library_phone TEXT NOT NULL,
      default_loan_days INTEGER NOT NULL,
      max_books_per_member INTEGER NOT NULL,
      allow_overdue_borrowing INTEGER NOT NULL DEFAULT 0 CHECK (allow_overdue_borrowing IN (0, 1)),
      enable_due_reminders INTEGER NOT NULL DEFAULT 1 CHECK (enable_due_reminders IN (0, 1)),
      maintenance_mode INTEGER NOT NULL DEFAULT 0 CHECK (maintenance_mode IN (0, 1)),
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      full_name TEXT NOT NULL,
      username TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'staff' CHECK (role IN ('super_admin', 'admin', 'staff', 'viewer')),
      permissions TEXT NOT NULL DEFAULT '{"can_view":true,"can_create":false,"can_edit":false,"can_delete":false,"can_manage_users":false}',
      is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      type TEXT NOT NULL DEFAULT 'info' CHECK (type IN ('info', 'warning', 'success', 'danger')),
      is_read INTEGER NOT NULL DEFAULT 0 CHECK (is_read IN (0, 1)),
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      username TEXT NOT NULL DEFAULT 'system',
      action TEXT NOT NULL CHECK (action IN ('CREATE', 'UPDATE', 'DELETE', 'LOGIN', 'ROLE_CHANGE')),
      entity_type TEXT NOT NULL,
      entity_id TEXT,
      details TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
    );
  `);

  const bookColumns = db.prepare('PRAGMA table_info(books)').all();
  const hasCoverColumn = bookColumns.some((col) => col.name === 'cover_image');
  if (!hasCoverColumn) {
    db.exec(
      "ALTER TABLE books ADD COLUMN cover_image TEXT NOT NULL DEFAULT '/covers/cover-default.svg'"
    );
  }

  const hasFilePathColumn = bookColumns.some((col) => col.name === 'file_path');
  if (!hasFilePathColumn) {
    db.exec(
      "ALTER TABLE books ADD COLUMN file_path TEXT NOT NULL DEFAULT ''"
    );
  }

  const hasIsDeletedColumn = bookColumns.some((col) => col.name === 'is_deleted');
  if (!hasIsDeletedColumn) {
    db.exec(
      'ALTER TABLE books ADD COLUMN is_deleted INTEGER NOT NULL DEFAULT 0'
    );
  }

  const hasDeletedAtColumn = bookColumns.some((col) => col.name === 'deleted_at');
  if (!hasDeletedAtColumn) {
    db.exec('ALTER TABLE books ADD COLUMN deleted_at DATETIME');
  }

  // تحديث أغلفة الكتب الموجودة التي لا تملك صورة مخصصة بعد
  const booksNeedingCover = db
    .prepare(
      "SELECT id, category FROM books WHERE cover_image IS NULL OR cover_image = '' OR cover_image = '/covers/cover-default.svg'"
    )
    .all();

  if (booksNeedingCover.length > 0) {
    const updateCover = db.prepare(
      'UPDATE books SET cover_image = ? WHERE id = ?'
    );
    const assignCoversTx = db.transaction((rows) => {
      for (const row of rows) {
        updateCover.run(pickCoverByCategory(row.category), row.id);
      }
    });
    assignCoversTx(booksNeedingCover);
  }

  const { totalBooks } = db
    .prepare('SELECT COUNT(*) AS totalBooks FROM books')
    .get();

  if (totalBooks === 0) {
    const insertBook = db.prepare(
      'INSERT INTO books (title, author, category, status, cover_image) VALUES (@title, @author, @category, @status, @cover_image)'
    );

    const seedAllBooks = db.transaction((books) => {
      for (const book of books) {
        insertBook.run(book);
      }
    });

    seedAllBooks(SEED_BOOKS);
  }

  const { totalMembers } = db
    .prepare('SELECT COUNT(*) AS totalMembers FROM members')
    .get();

  if (totalMembers === 0) {
    const insertMember = db.prepare(
      'INSERT INTO members (name, email, phone, membership_type, status) VALUES (@name, @email, @phone, @membership_type, @status)'
    );

    const seedAllMembers = db.transaction((members) => {
      for (const member of members) {
        insertMember.run(member);
      }
    });

    seedAllMembers(SEED_MEMBERS);
  }

  const { totalLoans } = db
    .prepare('SELECT COUNT(*) AS totalLoans FROM loans')
    .get();

  if (totalLoans === 0) {
    const members = db
      .prepare('SELECT id FROM members ORDER BY id ASC')
      .all();
    const borrowedBooks = db
      .prepare("SELECT id FROM books WHERE status = 'معار' ORDER BY id ASC")
      .all();
    const availableBook = db
      .prepare("SELECT id FROM books WHERE status = 'متاح' ORDER BY id ASC LIMIT 1")
      .get();

    if (members.length > 0) {
      const insertLoan = db.prepare(
        'INSERT INTO loans (book_id, member_id, loan_date, due_date, return_date, status) VALUES (@book_id, @member_id, @loan_date, @due_date, @return_date, @status)'
      );

      const seedInitialLoans = db.transaction(() => {
        borrowedBooks.slice(0, 2).forEach((book, index) => {
          const member = members[index % members.length];
          const isOverdue = index === 1;
          insertLoan.run({
            book_id: book.id,
            member_id: member.id,
            loan_date: formatDateOffset(isOverdue ? -18 : -4),
            due_date: formatDateOffset(isOverdue ? -2 : 10),
            return_date: null,
            status: isOverdue ? 'مستحقة' : 'جارية',
          });
        });

        if (availableBook) {
          const member = members[members.length - 1];
          insertLoan.run({
            book_id: availableBook.id,
            member_id: member.id,
            loan_date: formatDateOffset(-22),
            due_date: formatDateOffset(-8),
            return_date: formatDateOffset(-10),
            status: 'مرتجعة',
          });
        }
      });

      seedInitialLoans();
    }
  }

  const { totalSettings } = db
    .prepare('SELECT COUNT(*) AS totalSettings FROM settings')
    .get();

  if (totalSettings === 0) {
    db.prepare(
      `INSERT INTO settings (
        id,
        library_name,
        library_email,
        library_phone,
        default_loan_days,
        max_books_per_member,
        allow_overdue_borrowing,
        enable_due_reminders,
        maintenance_mode
      ) VALUES (
        1,
        @library_name,
        @library_email,
        @library_phone,
        @default_loan_days,
        @max_books_per_member,
        @allow_overdue_borrowing,
        @enable_due_reminders,
        @maintenance_mode
      )`
    ).run(DEFAULT_SETTINGS);
  }
}

/**
 * تهيئة حساب السوبر أدمن تلقائياً إذا لم يكن موجوداً مسبقاً في جدول users.
 */
export async function seedSuperAdmin() {
  const existingSuperAdmin = db
    .prepare("SELECT id, username FROM users WHERE role = 'super_admin' LIMIT 1")
    .get();

  if (existingSuperAdmin) {
    console.log(
      `[Seeder] حساب السوبر أدمن جاهز مسبقاً (اسم المستخدم: ${existingSuperAdmin.username})`
    );
    return existingSuperAdmin;
  }

  const fullName =
    process.env.SUPER_ADMIN_FULL_NAME?.trim() || 'المدير العام للنظام';
  const username =
    process.env.SUPER_ADMIN_USERNAME?.trim() || 'superadmin';
  const plainPassword =
    process.env.SUPER_ADMIN_PASSWORD || 'Admin@12345';

  const passwordHash = await bcrypt.hash(plainPassword, 10);
  const permissions = JSON.stringify({
    can_view: true,
    can_create: true,
    can_edit: true,
    can_delete: true,
    can_manage_users: true,
  });

  const result = db
    .prepare(
      `INSERT INTO users (
        full_name,
        username,
        password_hash,
        role,
        permissions,
        is_active
      ) VALUES (?, ?, ?, 'super_admin', ?, 1)`
    )
    .run(fullName, username, passwordHash, permissions);

  console.log(
    `[Seeder] تم إنشاء حساب السوبر أدمن بنجاح وهو جاهز الآن (اسم المستخدم: ${username})`
  );

  return { id: Number(result.lastInsertRowid), username };
}

initializeDatabase();
await seedSuperAdmin();

export default db;
