# الوثيقة التقنية الشاملة — نظام المكتبة الذكية (`smart-library`)

> **ملاحظة أمنية وتوثيقية:** تعتمد هذه الوثيقة على الفحص المباشر للكود المصدري الحالي للمشروع. أي ميزة غير موجودة أو غير مكتملة مذكورة صراحةً على أنها **غير موثقة / غير مطبّقة**، ولا تتضمن هذه الوثيقة أي كلمات مرور أو مفاتيح سرية أو بيانات مستخدمين فعلية.

---

## 1. التعريف بالنظام

- **اسم النظام:** نظام المكتبة الذكية (`smart-library` / حزمة الخادم `smart-library-server`).
- **الفكرة:** نظام إداري متكامل لإدارة فهرس الكتب، المستعيرين، عمليات الإعارة والإرجاع، التقارير التحليلية، المرفقات الرقمية، الإشعارات، الصلاحيات، وسجل التدقيق عبر واجهة ويب ثنائية اللغة (العربية `RTL` افتراضياً والإنجليزية `LTR`) متصلة بخادم REST API وقاعدة بيانات SQLite محلية.
- **المشكلة التي يعالجها:** الاستغناء عن السجلات الورقية أو الجداول المنفصلة التي تفتقر إلى الترابط اللحظي، التحكم بالصلاحيات، تتبع المتأخرات وسياسات الإعارة، حفظ مرفقات الأغلفة وملفات PDF، وأرشفة السجلات المحذوفة مع تتبع التدقيق الأمني.
- **الفئات المستفيدة:**
  1. **المدير العام للنظام (`super_admin`):** إدارة شاملة للنظام، إدارة الحسابات والأدوار، الاطلاع على سجل النشاط، إدارة سلة المهملات (الاستعادة والحذف النهائي)، وتنزيل النسخ الاحتياطية لقاعدة البيانات.
  2. **المدير (`admin`):** إدارة العمليات اليومية للمكتبة والسياسات وفق الصلاحيات الممنوحة له.
  3. **أمين المكتبة / الموظف (`staff`):** متابعة الفهرس والمستعيرين وعمليات الإعارة والإرجاع حسب الصلاحيات المفعّلة.
  4. **المشاهد (`viewer`):** استعراض البيانات والتقارير بصلاحية قراءة فقط (مع حجب صفحة الإعدادات).
- **الأهداف:**
  - توحيد إدارة الكتب والمستعيرين والإعارات في مصدر بيانات واحد متناسق (معاملات SQLite ذرية).
  - فرض حماية حقيقية على مستوى الخادم عبر JWT والصلاحيات التفصيلية (`RBAC`).
  - توفير مرونة شبكة بالواجهة عبر خدمة API موحدة وعزل أعطال البطاقات عبر `Promise.allSettled`.
  - دعم التشغيل المحلي والنشر السحابي من خدمة موحدة على Render.

---

## 2. الوظائف الرئيسية في النظام

### 2.1 المصادقة وإدارة الجلسة والحساب الشخصي
- **الوصف:** تسجيل الدخول، التحقق التلقائي من التوكن عند إعادة تحميل الصفحة، تسجيل الخروج الآمن عند انتهاء الصلاحية (`401`)، وتحديث بيانات الحساب الشخصي وكلمة المرور.
- **المدخلات:** `username`, `password` للدخول؛ و`full_name`, `username`, `currentPassword`, `newPassword` لتحديث الحساب الشخصي.
- **المخرجات:** رمز `JWT` (صالح لمدة `12h`) وكائن المستخدم الآمن بدون `password_hash`، أو رسالة خطأ عربية منظمة.
- **تسلسل الاستخدام:**
  1. يفتح المستخدم التطبيق ← يتحقق `AuthContext` من وجود رمز مخزن في `localStorage` ويرسل `GET /api/auth/me`.
  2. في حال عدم وجود رمز أو عدم صلاحيته يُعرض نموذج `LoginPage`.
  3. عند نجاح `POST /api/auth/login` يُحفظ التوكن والمستخدم وتُفتح لوحة التحكم.

### 2.2 إدارة الكتب (الفهرس، البحث المتقدم، المرفقات، QR، والاستيراد الجماعي)
- **الوصف:** عرض الكتب في وضع بطاقات تفاعلية أو جدول، البحث النصي المؤجّل (`400ms` debounce)، التصفية بالحالة والتصنيف والنطاق الزمني، الفرز، تقسيم الصفحات، إضافة/تعديل الكتب مع مرفق (صورة أو PDF)، توليد وطباعة ملصقات QR، والاستيراد الجماعي من CSV.
- **المدخلات:** حقول الكتاب (`title`, `author`, `category`, `status`, `coverImage`) + ملف اختياري `attachment` بصيغة `PNG/JPG/JPEG/PDF` (حتى `5MB`)، أو مصفوفة صفوف `rows` في الاستيراد الجماعي (حتى 500 صف).
- **المخرجات:** سجل الكتاب المحدّث متضمناً `coverImage` و`filePath`، أو تقرير استيراد (`totalRows`, `insertedCount`, `skippedCount`, `skippedRows`)، أو صورة/ملصق QR قابل للتنزيل (`PNG`) والطباعة.
- **تسلسل الاستخدام (الرفع والاستيراد):**
  1. يختار المستخدم صورة أو PDF عبر السحب والإفلات في `FileUploadDropzone`، ويُفحص النوع والحجم محلياً قبل الإرسال.
  2. عند الحفظ يُرفع عبر `XMLHttpRequest` (`uploadWithProgress`) مع عرض النسبة المئوية وزر «إلغاء الرفع».
  3. في الاستيراد، يُحلّل ملف CSV محلياً (`parseBooksCsvText`)، وتُعاين أول 5 صفوف في `CsvImportModal` قبل إرسالها إلى `POST /api/import`.

### 2.3 الحذف الآمن (Soft Delete) والأرشيف / سلة المهملات
- **الوصف:** نقل الكتاب المحذوف إلى حالة `is_deleted = 1` مع تسجيل `deleted_at` وإبقاء مرفقاته على القرص، مع صفحة مخصصة للمدير العام (`super_admin`) لاستعادة السجلات أو حذفها نهائياً.
- **المدخلات:** `bookId`؛ مع فحص وجود إعارات نشطة غير مرتجعة (`status != 'مرتجعة'`) قبل الحذف المؤقت أو النهائي.
- **المخرجات:** إخفاء السجل من الفهرس والتقارير والإحصائيات عند الحذف الآمن، إعادته للفهرس عند الاستعادة، أو حذفه نهائياً من SQLite وحذف مرفقاته غير المشتركة من `uploads/` بعد `COMMIT`.

### 2.4 إدارة المستعيرين
- **الوصف:** استعراض المستعيرين والبحث بالاسم/البريد/الهاتف والتصفية بالحالة (`نشط`, `متأخر`, `موقوف`)، وإضافة/تعديل/حذف المستعيرين.
- **المدخلات:** `name`, `email`, `phone`, `membershipType` (`عضو قياسي`, `عضو باحث`, `عضو مميز`), `status`.
- **المخرجات:** سجل المستعير مع عداد `activeLoans` المحسوب من جدول `loans`. عند حذف مستعير تُعاد أي كتب معارة له إلى حالة `'متاح'` داخل معاملة واحدة.

### 2.5 عمليات الإعارة وتطبيق السياسات
- **الوصف:** تسجيل إعارات جديدة، تتبع الإعارات الجارية والمستحقة (تُحسب تلقائياً مقارنةً بالتاريخ المحلي `date('now', 'localtime')`)، وتسجيل الإرجاع أو حذف السجل.
- **المدخلات:** `bookId`, `memberId`, `loanDate`, `dueDate`.
- **المخرجات:** سجل الإعارة وتحديث حالة الكتاب تلقائياً إلى `'معار'` أو `'متاح'`.
- **تسلسل التحقق التلقائي:** يفحص الخادم داخل معاملة SQLite: عدم تفعيل وضع الصيانة (`maintenance_mode`)، توفر الكتاب (`'متاح'`) وعدم حذفه، عدم إيقاف المستعير، عدم تجاوز `max_books_per_member`، ومنع الإعارة للمتأخرين عند تعطيل `allow_overdue_borrowing`.

### 2.6 التقارير التحليلية والتصدير والطباعة
- **الوصف:** تجميع إحصائيات الكتب والإعارات والمستعيرين، التوزيع حسب الحالة والتصنيف، حركة آخر 30 يوماً (أو نطاق تاريخ محدد)، الكتب الأكثر استعارة، أنشط المستعيرين، وقائمة الإعارات المتأخرة.
- **المدخلات:** `period` (`all`, `30d`, `90d`) و`dateFrom`, `dateTo` (`YYYY-MM-DD`).
- **المخرجات:** لوحة رسوم وجداول، وتصدير ملف `CSV` مبدوء بـ `\uFEFF` (`UTF-8 BOM`)، وطباعة/حفظ كـ PDF عبر `window.print()` وقواعد `@media print`.

### 2.7 الإشعارات الداخلية وسجل التدقيق وإعدادات النظام والنسخ الاحتياطي
- **الإشعارات:** إنشاء إشعارات تلقائية عند أحداث الكتب والإعارات والاستيراد والحذف/الاستعادة، وتحديثها كل 30 ثانية في الشريط العلوي مع تمييز غير المقروء وزر «تحديد الكل كمقروء».
- **سجل النشاط (`Audit Log`):** توثيق عمليات `CREATE`, `UPDATE`, `DELETE`, `LOGIN`, `ROLE_CHANGE` مع البحث والترقيم والتصفية بنوع العملية.
- **الإعدادات والنسخ الاحتياطي:** تعديل هوية المكتبة وسياسات الإعارة واستعادة الإعدادات الافتراضية، وبطاقة حصرية للـ `super_admin` لتنزيل نسخة احتياطية كاملة ومتسقة بصيغة `.sqlite`.

---

## 3. واجهة المستخدم (UI)

### 3.1 الصفحات الرئيسية (`src/pages/` و`src/App.jsx`)
- [LoginPage.jsx](file:///c:/Projecs/smart-library/src/pages/LoginPage.jsx): صفحة الدخول (تظهر تلقائياً عند غياب الجلسة الصالحة).
- الأقسام الداخلية المدارة عبر حالة `activeSection` داخل `AuthenticatedDashboard` في [App.jsx](file:///c:/Projecs/smart-library/src/App.jsx):
  - `dashboard`: لوحة التحكم (بطاقة ترحيب، مؤشرات إحصائية 4 بطاقات، ملخص تقارير سريع، وجدول/بطاقات الكتب).
  - `books`: فهرس الكتب والبحث المتقدم والاستيراد وQR.
  - `borrowers`: [BorrowersSection.jsx](file:///c:/Projecs/smart-library/src/components/BorrowersSection.jsx).
  - `loans`: [LoansSection.jsx](file:///c:/Projecs/smart-library/src/components/LoansSection.jsx).
  - `reports`: [ReportsSection.jsx](file:///c:/Projecs/smart-library/src/components/ReportsSection.jsx).
  - `users`: [UsersManagementPage.jsx](file:///c:/Projecs/smart-library/src/pages/UsersManagementPage.jsx) (تتطلب `can_manage_users`).
  - `auditLogs`: [AuditLogsPage.jsx](file:///c:/Projecs/smart-library/src/pages/AuditLogsPage.jsx) (تتطلب `can_manage_users`).
  - `trash`: [TrashPage.jsx](file:///c:/Projecs/smart-library/src/pages/TrashPage.jsx) (تتطلب `super_admin`).
  - `settings`: [SettingsSection.jsx](file:///c:/Projecs/smart-library/src/components/SettingsSection.jsx) (محجوبة عن دور `viewer`).

### 3.2 المكونات والخطافات (`src/components/`، `src/hooks/`، `src/context/`)
- **الهيكل والتنقل:** [Header.jsx](file:///c:/Projecs/smart-library/src/components/Header.jsx)، [Sidebar.jsx](file:///c:/Projecs/smart-library/src/components/Sidebar.jsx)، [WelcomeBanner.jsx](file:///c:/Projecs/smart-library/src/components/WelcomeBanner.jsx)، [StatsGrid.jsx](file:///c:/Projecs/smart-library/src/components/StatsGrid.jsx)، [StatCard.jsx](file:///c:/Projecs/smart-library/src/components/StatCard.jsx)، [SystemAlertsBar.jsx](file:///c:/Projecs/smart-library/src/components/SystemAlertsBar.jsx)، [NotificationsMenu.jsx](file:///c:/Projecs/smart-library/src/components/NotificationsMenu.jsx)، [LanguageToggle.jsx](file:///c:/Projecs/smart-library/src/components/LanguageToggle.jsx)، [InteractiveCursor.jsx](file:///c:/Projecs/smart-library/src/components/InteractiveCursor.jsx)، [Icons.jsx](file:///c:/Projecs/smart-library/src/components/Icons.jsx).
- **النوافذ المنبثقة (`Modals`):** [BookFormModal.jsx](file:///c:/Projecs/smart-library/src/components/BookFormModal.jsx)، [BookDetailsModal.jsx](file:///c:/Projecs/smart-library/src/components/BookDetailsModal.jsx)، [FileUploadDropzone.jsx](file:///c:/Projecs/smart-library/src/components/FileUploadDropzone.jsx)، [QrLabelModal.jsx](file:///c:/Projecs/smart-library/src/components/QrLabelModal.jsx)، [CsvImportModal.jsx](file:///c:/Projecs/smart-library/src/components/CsvImportModal.jsx)، [MemberFormModal.jsx](file:///c:/Projecs/smart-library/src/components/MemberFormModal.jsx)، [LoanFormModal.jsx](file:///c:/Projecs/smart-library/src/components/LoanFormModal.jsx)، [UserFormModal.jsx](file:///c:/Projecs/smart-library/src/components/UserFormModal.jsx)، [ChangePasswordModal.jsx](file:///c:/Projecs/smart-library/src/components/ChangePasswordModal.jsx)، [AccountProfileModal.jsx](file:///c:/Projecs/smart-library/src/components/AccountProfileModal.jsx)، [ConfirmModal.jsx](file:///c:/Projecs/smart-library/src/components/ConfirmModal.jsx)، [FieldError.jsx](file:///c:/Projecs/smart-library/src/components/FieldError.jsx).
- **السياقات والخطافات:** `AuthContext`, `ThemeContext`, `LanguageContext`؛ والخطافات `useBooks`, `useMembers`, `useLoans`, `useReports`, `useSettings`, `useNotifications`, `useUsers`, `useAuditLogs`, `useTrashBooks`, `useAuth`, `useTheme`, `useLanguage`.

### 3.3 مسارات التنقل والتفاعل
- التنقل يعتمد على **الحالة البرمجية (`useState('dashboard')`)** في [App.jsx](file:///c:/Projecs/smart-library/src/App.jsx) وفق مصفوفة `NAV_ITEMS` في [mockData.js](file:///c:/Projecs/smart-library/src/data/mockData.js)، وليس عبر مسارات URL (`react-router` غير مستخدم).
- الكتابة في مربع البحث بالرأس أثناء التواجد في صفحة فرعية غير `loans`/`borrowers` تنقل المستخدم تلقائياً إلى قسم `books`.

---

## 4. البنية التقنية ومخطط تدفق البيانات

### 4.1 التقنيات والمكتبات الفعلية
- **الواجهة الأمامية ([package.json](file:///c:/Projecs/smart-library/package.json)):**
  - `react` (`^19.3.1`), `react-dom` (`^19.3.1`)
  - `qrcode` (`^1.5.4`) لتوليد رموز QR محلياً كـ Data URL
  - أدوات التطوير والبناء: `vite` (`^8.4.0`), `@vitejs/plugin-react` (`^6.3.0`), `oxlint` (`^1.94.0`)
  - خط `Tajawal` مدمج محلياً بصيغة `.woff2` في `src/assets/fonts/` و[fonts.css](file:///c:/Projecs/smart-library/src/styles/fonts.css)
- **الخادم الخلفي ([server/package.json](file:///c:/Projecs/smart-library/server/package.json)):**
  - `express` (`^5.1.0`), `cors` (`^2.8.5`), `better-sqlite3` (`^13.2.0`), `bcryptjs` (`^3.0.3`), `jsonwebtoken` (`^9.0.3`), `multer` (`^2.5.0`)

### 4.2 مخطط تدفق البيانات
```mermaid
flowchart LR
  UI["React UI (Pages & Modals)"] --> Hooks["Custom Hooks (useBooks, useLoans, ...)"]
  Hooks --> ApiSvc["src/services/api.js (apiClient & uploadWithProgress)"]
  ApiSvc -->|"HTTP/JSON or FormData + Bearer JWT"| Express["Express 5 Server (server/index.js)"]
  Express --> AuthMW["authMiddleware (verifyToken, RBAC)"]
  AuthMW --> Routes["Routes (books, members, loans, reports, users, audit, import, backup)"]
  Routes -->|"better-sqlite3 (WAL + FK)"| SQLite[("SQLite DB")]
  Routes -->|"multer / fs"| Uploads[("uploads/ & os.tmpdir()")]
  Express -->|"Production Static + SPA Fallback"| Dist["dist/"]
```

---

## 5. قاعدة البيانات

### 5.1 آلية الاتصال والتهيئة ([server/database.js](file:///c:/Projecs/smart-library/server/database.js))
- تتصل وحدة `database.js` بقاعدة بيانات SQLite باستخدام `better-sqlite3` عبر المسار المحدّد في `DATABASE_PATH` أو `DATABASE_URL` (مع دعم صيغة `file:` أو المسار النسبي/المطلق)، وتنشئ المجلد الأب تلقائياً، وتعتمد افتراضياً `server/library.db`.
- تُفعّل عند الاتصال مباشرة:
  - `PRAGMA foreign_keys = ON`
  - `PRAGMA journal_mode = WAL`
- عند الإقلاع تستدعي `initializeDatabase()` لإنشاء الجداول بـ `CREATE TABLE IF NOT EXISTS` وترقية أعمدة `books` بأمان عبر `PRAGMA table_info(books)` وبذر البيانات الأولية في الجداول الفارغة فقط، ثم تستدعي `await seedSuperAdmin()`.

### 5.2 الجداول والحقول والعلاقات
| الجدول | الحقول والقيود الأساسية | العلاقات والمفاتيح |
| --- | --- | --- |
| `books` | `id` (PK), `title`, `author`, `category`, `status` (`'متاح'` \| `'معار'`), `cover_image`, `file_path`, `is_deleted` (`0`/`1`), `deleted_at`, `created_at` | جدول رئيسي يُشار إليه من `loans.book_id` |
| `members` | `id` (PK), `name`, `email` (`UNIQUE`), `phone`, `membership_type`, `status` (`'نشط'` \| `'متأخر'` \| `'موقوف'`), `created_at` | جدول رئيسي يُشار إليه من `loans.member_id` |
| `loans` | `id` (PK), `book_id`, `member_id`, `loan_date`, `due_date`, `return_date`, `status` (`'جارية'` \| `'مستحقة'` \| `'مرتجعة'`) | `FK(book_id) -> books(id) ON DELETE CASCADE`, `FK(member_id) -> members(id) ON DELETE CASCADE` |
| `settings` | `id` (`CHECK id = 1`), `library_name`, `library_email`, `library_phone`, `default_loan_days`, `max_books_per_member`, `allow_overdue_borrowing` (`0`/`1`), `enable_due_reminders` (`0`/`1`), `maintenance_mode` (`0`/`1`), `updated_at` | سجل وحيد للإعدادات (`id = 1`) |
| `users` | `id` (PK), `full_name`, `username` (`UNIQUE`), `password_hash`, `role` (`super_admin`\|`admin`\|`staff`\|`viewer`), `permissions` (JSON نصي), `is_active` (`0`/`1`), `created_at`, `updated_at` | يُشار إليه من `notifications` و`audit_logs` |
| `notifications` | `id` (PK), `user_id` (nullable للإشعارات العامة), `title`, `message`, `type` (`info`\|`warning`\|`success`\|`danger`), `is_read` (`0`/`1`), `created_at` | `FK(user_id) -> users(id) ON DELETE CASCADE` |
| `audit_logs` | `id` (PK), `user_id` (nullable), `username`, `action` (`CREATE`\|`UPDATE`\|`DELETE`\|`LOGIN`\|`ROLE_CHANGE`), `entity_type`, `entity_id`, `details`, `created_at` | `FK(user_id) -> users(id) ON DELETE SET NULL` |

```mermaid
erDiagram
  books ||--o{ loans : "book_id (CASCADE)"
  members ||--o{ loans : "member_id (CASCADE)"
  users ||--o{ notifications : "user_id (CASCADE)"
  users ||--o{ audit_logs : "user_id (SET NULL)"
```

---

## 6. واجهات API

| المسار | النوع | المصادقة والصلاحية | المدخلات / المعاملات | المخرجات الرئيسية |
| --- | --- | --- | --- | --- |
| `/api/health` | `GET` | عام (بدون مصادقة) | — | `{ success, status: 'ok', message, uptimeSeconds }` |
| `/api/auth/login` | `POST` | عام | JSON `{ username, password }` | `{ success, token, user }` (بدون `password_hash`) |
| `/api/auth/me` | `GET` | `verifyToken` | Header `Authorization: Bearer` | `{ success, user }` |
| `/api/auth/profile` | `PATCH` | `verifyToken` | `{ full_name, username, currentPassword?, newPassword? }` | `{ success, message, user }` |
| `/api/stats` | `GET` | `verifyToken` + `can_view` | — | `{ totalBooks, totalBorrowers, borrowedBooks, availableBooks }` |
| `/api/books` | `GET` | `verifyToken` + `can_view` | `search, status, category, dateFrom, dateTo, sortBy, order, page, limit` | `{ data, totalCount, totalPages, currentPage, limit, categories }` |
| `/api/books` | `POST` | `verifyToken` + `can_create` | JSON أو `FormData` (`attachment` اختياري) | `{ success, data: book }` |
| `/api/books/:id` | `PUT` | `verifyToken` + `can_edit` | JSON أو `FormData` + `removeAttachment` اختياري | `{ success, data: book }` |
| `/api/books/:id` | `DELETE` | `verifyToken` + `can_delete` | `:id` | نقل للسلة (`is_deleted = 1`)، أو `409` عند وجود إعارة نشطة |
| `/api/books/trash` | `GET` | `verifyToken` + `super_admin` | — | قائمة الكتب المحذوفة مؤقتاً |
| `/api/books/:id/restore` | `PATCH` | `verifyToken` + `super_admin` | `:id` | استعادة الكتاب للفهرس (`is_deleted = 0`) |
| `/api/books/:id/permanent` | `DELETE` | `verifyToken` + `super_admin` | `:id` | حذف نهائي من SQLite + تنظيف المرفقات غير المرتبطة |
| `/api/import` | `POST` | `verifyToken` + `can_create` | `{ rows: [...] }` (حد أقصى 500) | `{ totalRows, insertedCount, skippedCount, skippedRows }` |
| `/api/members` | `GET` / `POST` | `verifyToken` + `can_view` / `can_create` | بيانات المستعير | قائمة أو سجل المستعير مع `activeLoans` |
| `/api/members/:id` | `PUT` / `DELETE` | `verifyToken` + `can_edit` / `can_delete` | `:id` وبيانات المستعير | المستعير المعدّل أو `{ success, id }` |
| `/api/loans` | `GET` / `POST` | `verifyToken` + `can_view` / `can_create` | `status?` أو `{ bookId, memberId, loanDate, dueDate }` | سجل الإعارات أو الإعارة المنشأة |
| `/api/loans/:id/return` | `PATCH` | `verifyToken` + `can_edit` | `:id` | تحديث الإعارة إلى `'مرتجعة'` والكتاب إلى `'متاح'` |
| `/api/loans/:id` | `DELETE` | `verifyToken` + `can_delete` | `:id` | حذف الإعارة وإرجاع الكتاب `'متاح'` إن لم يُرجع |
| `/api/reports/summary` و`/api/reports` | `GET` | `verifyToken` + `can_view` | `period, dateFrom, dateTo` | `summary, statusDistribution, categories, dailyActivity, topBooks, topMembers, membershipBreakdown, overdueList` |
| `/api/notifications` | `GET` | `verifyToken` | — | أحدث 20 إشعاراً + `unreadCount` |
| `/api/notifications/read-all` | `PATCH` | `verifyToken` | — | `{ updatedCount, unreadCount: 0 }` |
| `/api/notifications/:id/read` | `PATCH` | `verifyToken` | `:id` | الإشعار المحدّث + `unreadCount` |
| `/api/settings` | `GET` / `PUT` | `verifyToken` (غير `viewer`) + `can_view` / `can_edit` | كائن الإعدادات | كائن الإعدادات المحدّث |
| `/api/settings/reset` | `POST` | `verifyToken` (غير `viewer`) + `can_edit` | — | استعادة `DEFAULT_SETTINGS` |
| `/api/users` | `GET` / `POST` | `verifyToken` + `can_manage_users` | بيانات المستخدم | قائمة أو مستخدم آمن بدون `password_hash` |
| `/api/users/:id` | `PUT` / `DELETE` | `verifyToken` + `can_manage_users` | بيانات التعديل أو `:id` | منع تعديل/حذف آخر `super_admin` أو حذف النفس |
| `/api/users/:id/password` | `PATCH` | `verifyToken` + `can_manage_users` | `{ newPassword }` | رسالة نجاح (تغيير كلمة مرور `super_admin` مقتصر على `super_admin`) |
| `/api/audit-logs` | `GET` | `verifyToken` + `can_manage_users` | `search, action, page, limit` | `{ data, totalCount, totalPages, currentPage, limit }` |
| `/api/backup/download` | `GET` | `verifyToken` + `super_admin` | — | تدفق ملف `.sqlite` مؤرخ (`backup-YYYY-MM-DD.sqlite`) |

---

## 7. الأمان

- **المصادقة والرموز:** تعتمد على JWT موقّع بصلاحية `12h` عبر `jsonwebtoken`، ومُتحقق منه في كل طلب عبر `verifyToken` الذي يستعلم عن حالة المستخدم الحالية (`is_active`) من SQLite في كل طلب.
- **المفاتيح السرية:** يُقرأ سر التوقيع من `JWT_SECRET` أو `SESSION_SECRET`. في بيئة الإنتاج (`NODE_ENV=production`) لا يُستخدم أي سر تطويري ثابت، وإذا غاب المتغير يُولّد سر عشوائي وقت التشغيل مع تحذير، مع وجود قيمة تطويرية احتياطية لبيئة التطوير فقط.
- **تشفير كلمات المرور:** عبر `bcryptjs` بمعامل تكلفة `10` جولات، ولا يُرجع حقل `password_hash` في أي استجابة API.
- **التحكم بالصلاحيات (`RBAC`):** تطبيق `requirePermission(key)` و`requireSuperAdmin` على مسارات الخادم، وإخفاء العناصر غير المصرح بها في الواجهة، مع إجبار الخروج الآمن عند رد الخادم بـ `401`.
- **حماية المدخلات وSQL:**
  - استعلامات معامَلة (`?` و`@named`) في جميع الاستعلامات.
  - فرز `GET /api/books` عبر قائمة بيضاء مع فحص `Object.hasOwn(BOOK_SORT_WHITELIST, sortKey)` لمنع حقن خصائص `Object.prototype`.
  - دوال تحقق مشتركة في [validators.js](file:///c:/Projecs/smart-library/server/utils/validators.js) و[formValidation.js](file:///c:/Projecs/smart-library/src/utils/formValidation.js) ترجع أخطاء `400` مهيكلة `{ message, errors }`.
- **أمان رفع الملفات وحذفها:** تقييد `multer` بـ `5MB` وامتدادات/MIME (`PNG, JPG, JPEG, PDF`)، وتسمية عشوائية، والتحقق في `deleteUploadedFile` عبر regex `/^\/uploads\/[^\\/]+$/` و`fs.lstatSync` و`fs.realpathSync` داخل `UPLOADS_DIR`.
- **CORS ومعالجة الأخطاء:** تقييد CORS في الإنتاج إلى النطاق المحدّد (`CORS_ORIGIN` / `https://smart-library-ul3i.onrender.com`) مع `credentials: true`؛ ولا يكشف [errorHandler.js](file:///c:/Projecs/smart-library/server/middleware/errorHandler.js) مكدس الأخطاء (`stack`) في أخطاء `500`.

---

## 8. التثبيت والتشغيل

### 8.1 المتطلبات والاعتماديات
- **Node.js** (متوافق مع `process.loadEnvFile` وESM؛ البيئة المختبرة: Node `v26.15.0`) + `npm`.
- أدوات بناء أصلية مطلوبة فقط إذا احتاج `better-sqlite3` إعادة بناء (`node-gyp`) على النظام الهدف.

### 8.2 المتغيرات البيئية (موثقة في [.env.example](file:///c:/Projecs/smart-library/.env.example))
- **الخادم:** `NODE_ENV`, `PORT` (افتراضي `5000`), `HOST` (افتراضي `0.0.0.0`), `CORS_ORIGIN`, `JWT_SECRET`, `SESSION_SECRET`, `DATABASE_URL` أو `DATABASE_PATH`, `UPLOADS_DIR`, `SUPER_ADMIN_FULL_NAME`, `SUPER_ADMIN_USERNAME`, `SUPER_ADMIN_PASSWORD`.
- **الواجهة الأمامية:** `VITE_API_URL` (اختياري؛ يُترك فارغاً لاستخدام المسار النسبي `/api` على نفس النطاق).
- **سكربت الاختبار:** `SMOKE_BASE_URL`, `SMOKE_PORT`.

### 8.3 أوامر التشغيل والبناء
```bash
# تثبيت اعتماديات الواجهة والخادم
npm install
npm --prefix server install

# التشغيل المحلي للتطوير (في نافذتين منفصلتين)
npm --prefix server run dev
npm run dev

# فحص الأكواد وبناء الإنتاج
npm run lint
npm run build

# تشغيل الإنتاج الموحد محلياً أو سحابياً
npm start

# تشغيل فحص التكامل الآلي
npm run smoke-test
```

---

## 9. النشر السحابي على Render

تمت تهيئة المشروع في [render.yaml](file:///c:/Projecs/smart-library/render.yaml) و[package.json](file:///c:/Projecs/smart-library/package.json) للعمل كخدمة **Web Service** واحدة:

1. **ربط المستودع على Render** (أو استخدام Blueprint من `render.yaml`).
2. **أوامر الخدمة:**
   - **Build Command:** `npm install --include=dev && npm --prefix server install && npm run build` (أو `npm run render:build`)
   - **Start Command:** `npm start`
   - **Health Check Path:** `/api/health`
3. **إعداد البيئة:** ضبط `NODE_ENV=production`، `HOST=0.0.0.0`، `CORS_ORIGIN=https://smart-library-ul3i.onrender.com`، `VITE_API_URL=""`، وتوليد `JWT_SECRET` و`SESSION_SECRET` وتعيين بيانات المدير العام الأولي عبر `SUPER_ADMIN_USERNAME` و`SUPER_ADMIN_PASSWORD`.
4. **ملاحظة التخزين في الخطة المجانية مقابل المدفوعة:**
   - في **الخطة المجانية (Ephemeral Disk):** يُعاد ضبط ملف قاعدة البيانات `library.db` ومجلد `uploads/` عند إعادة بناء/نوم الحاوية، وتُنشأ الجداول وحساب المدير الأولي تلقائياً عند التشغيل. تعمل ميزات QR، استيراد CSV، والنسخ الاحتياطي (`GET /api/backup/download` عبر `os.tmpdir()`) بشكل سليم.
   - في **الخطة الدائمة (Persistent Disk):** يُنصح بربط قرص على `/var/data` وتعيين `DATABASE_URL=/var/data/library.db` و`UPLOADS_DIR=/var/data/uploads`.

---

## 10. الصيانة والتطوير

- **إضافة وظيفة أو مورد جديد:**
  1. أضف الجدول أو العمود في `initializeDatabase()` داخل [server/database.js](file:///c:/Projecs/smart-library/server/database.js) بأسلوب آمن (`CREATE TABLE IF NOT EXISTS` / `PRAGMA table_info`).
  2. أنشئ دوال التحقق في [server/utils/validators.js](file:///c:/Projecs/smart-library/server/utils/validators.js) و[src/utils/formValidation.js](file:///c:/Projecs/smart-library/src/utils/formValidation.js).
  3. أنشئ مسار Express في `server/routes/` محمياً بـ `verifyToken` والصلاحية المناسبة، واستخدم `db.transaction` و`logAudit`/`createNotification` بعد النجاح، ثم اربطه قبل `/api` 404 في [server/index.js](file:///c:/Projecs/smart-library/server/index.js).
  4. أضف Hook في `src/hooks/` يعتمد على `apiClient` في [src/services/api.js](file:///c:/Projecs/smart-library/src/services/api.js) مع `requestKey` و`signal`، وأضف النصوص في [src/i18n/translations.js](file:///c:/Projecs/smart-library/src/i18n/translations.js) وعنصراً في `NAV_ITEMS` إن لزم.
- **ملاحظات فنية ومشكلات معروفة في الكود الحالي:**
  - **استعادة النسخة الاحتياطية من الواجهة:** غير مطبّقة؛ يتوفر التنزيل فقط (`GET /api/backup/download`)، والاستعادة حالياً تتم يدوياً باستبدال ملف SQLite وإعادة التشغيل.
  - **توجيه URL في المتصفح ورابط QR:** التنقل داخلي عبر الحالة `activeSection`؛ كما أن رابط QR المُولّد (`/?bookId=...&ref=...`) في [QrLabelModal.jsx](file:///c:/Projecs/smart-library/src/components/QrLabelModal.jsx) لا يُقرأ تلقائياً في [App.jsx](file:///c:/Projecs/smart-library/src/App.jsx) لفتح تفاصيل الكتاب عند المسح.
  - **حقل `enableDueReminders` في الإعدادات:** يقرأه [settings.js](file:///c:/Projecs/smart-library/server/routes/settings.js#L88) من `req.body` مباشرة بدلاً من كائن التحقق المعاد من `validateSettingsInput`.
  - **صلاحية سجل التدقيق (`GET /api/audit-logs`):** متاحة لكل من يملك `can_manage_users` (وليس `super_admin` حصراً).
  - **حجم الحزمة الأمامية:** بناء الإنتاج ينتج ملف JS بحجم `557.58 kB` مع تحذير Vite المعتاد لغياب تقسيم الشيفرة الديناميكي (`codeSplitting`).
  - **التغطية التوثيقية الداخلية:** تفاصيل الترحيلات التلقائية والنسخ الاحتياطي غير مغطاة باختبارات وحدات مفصلة داخل المستودع؛ ملف [README.md](file:///c:/Projecs/smart-library/README.md) يغطي التشغيل والنشر الأساسي.

---

## 11. الاختبار والتحقق

### 11.1 ما تم اختباره فعلياً
- **فحص جودة الشيفرة (`npm run lint`):** اجتاز `oxlint` 78 ملفاً بـ `0 warnings` و`0 errors`.
- **البناء الإنتاجي النظيف (`npm run render:build`):** اكتمل بناء `vite build` وإخراج `dist/` مع التحقق من خلو حزمة `dist/` من أي إشارة إلى `localhost:5000`.
- **اختبار التكامل الخفيف ([scripts/smoke-test.js](file:///c:/Projecs/smart-library/scripts/smoke-test.js)):** يختبر آلياً رفض الطلبات بدون توكن (`401`)، دخول `superadmin`، رفض غير المخوّلين بحساب `viewer` مؤقت (`403`)، دورة حياة الكتاب الكاملة (إنشاء ← بحث ← تعديل ← حذف آمن/أرشيف ← حذف نهائي)، واستجابة وأزمنة `/api/notifications` و`/api/reports/summary`. *(اجتاز 21/21 فحصاً).*
- **تحققات مؤقتة خلال التطوير (خارج المستودع):** فحص نمط Render الإنتاجي (`NODE_ENV=production`, CORS، تقديم `dist/` وSPA fallback، وJSON `404` للـ `/api/*` و`/uploads/*` المفقودة)، وفحص خدمة الشبكة (`apiClient`, `timeout`, `requestKey`, `uploadWithProgress`, `Promise.allSettled`).

### 11.2 ما لم يُختبر آلياً والمخاطر المعروفة
- **لم تُختبر آلياً:** اختبارات واجهة مستخدم شاملة داخل متصفح حقيقي (`Playwright` / `Cypress`) عبر جميع المقاسات والوضع الليلي/النهاري وتفاصيل النماذج (`E2E UI tests` غير موثقة/غير موجودة في المستودع)، كما لم يُختبر التشغيل الفعلي على خادم Render الحي بعد الدفع الأخير لعدم إتمام النشر السحابي من بيئة العمل المحلية.
- **المخاطر المعروفة:**
  - تشغيل الخطة المجانية على Render بدون Persistent Disk يفقد البيانات الجديدة والمرفقات المرفوعة عند نوم الحاوية أو إعادة النشر.
  - عدم تعيين `JWT_SECRET` ثابت في بيئة الإنتاج يؤدي إلى توليد سر جديد عند كل إعادة تشغيل، ما يُبطل الجلسات المفتوحة للمستخدمين.
  - استخدام بيانات البذر الافتراضية دون تغييرها عند النشر يعرّض حساب المدير الأولي للمخاطر الأمنية.
