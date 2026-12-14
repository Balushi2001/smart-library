export const NAV_ITEMS = [
  { id: 'dashboard', label: 'لوحة التحكم', icon: 'dashboard' },
  { id: 'books', label: 'الكتب', icon: 'books' },
  { id: 'borrowers', label: 'المستعيرون', icon: 'users' },
  { id: 'loans', label: 'عمليات الإعارة', icon: 'loans' },
  { id: 'reports', label: 'التقارير', icon: 'reports' },
  { id: 'settings', label: 'الإعدادات', icon: 'settings' },
];

export const LIBRARY_STATS = [
  {
    id: 'total-books',
    title: 'إجمالي الكتب',
    value: 1248,
    note: '+24 كتاباً هذا الشهر',
    tone: 'primary',
    icon: 'books',
  },
  {
    id: 'total-borrowers',
    title: 'عدد المستعيرين',
    value: 342,
    note: '18 مستعيراً جديداً',
    tone: 'info',
    icon: 'users',
  },
  {
    id: 'borrowed-books',
    title: 'الكتب المعارة',
    value: 186,
    note: 'نسبة الإعارة 14.9%',
    tone: 'warning',
    icon: 'loans',
  },
  {
    id: 'available-books',
    title: 'الكتب المتاحة',
    value: 1062,
    note: 'جاهزة للاستعارة الفورية',
    tone: 'success',
    icon: 'available',
  },
];

export const SAMPLE_BOOKS = [
  {
    id: 'BK-101',
    title: 'مقدمة ابن خلدون',
    author: 'عبد الرحمن بن خلدون',
    category: 'التاريخ والاجتماع',
    status: 'متاح',
  },
  {
    id: 'BK-102',
    title: 'عبقرية عمر',
    author: 'عباس محمود العقاد',
    category: 'التراجم والسير',
    status: 'معار',
  },
  {
    id: 'BK-103',
    title: 'الأيام',
    author: 'طه حسين',
    category: 'الأدب العربي',
    status: 'متاح',
  },
  {
    id: 'BK-104',
    title: 'أساسيات هندسة البرمجيات',
    author: 'د. أحمد الشريف',
    category: 'علوم الحاسوب',
    status: 'معار',
  },
  {
    id: 'BK-105',
    title: 'الذكاء الاصطناعي وتطبيقاته الحديثة',
    author: 'د. سارة المنصور',
    category: 'التقنية والبيانات',
    status: 'متاح',
  },
];

export const SAMPLE_BORROWERS = [
  {
    id: 'BR-201',
    name: 'خالد بن عبد الله السالم',
    membership: 'عضو مميز',
    activeLoans: 2,
    status: 'نشط',
  },
  {
    id: 'BR-202',
    name: 'نورة محمد العتيبي',
    membership: 'عضو باحث',
    activeLoans: 1,
    status: 'نشط',
  },
  {
    id: 'BR-203',
    name: 'فيصل راشد الدوسري',
    membership: 'عضو قياسي',
    activeLoans: 1,
    status: 'متأخر',
  },
];

export const SAMPLE_LOANS = [
  {
    id: 'LN-401',
    bookTitle: 'عبقرية عمر',
    borrower: 'خالد بن عبد الله السالم',
    loanDate: '2026-12-01',
    dueDate: '2026-12-15',
    status: 'جارية',
  },
  {
    id: 'LN-402',
    bookTitle: 'أساسيات هندسة البرمجيات',
    borrower: 'نورة محمد العتيبي',
    loanDate: '2026-11-28',
    dueDate: '2026-12-12',
    status: 'مستحقة',
  },
  {
    id: 'LN-403',
    bookTitle: 'مقدمة ابن خلدون',
    borrower: 'فيصل راشد الدوسري',
    loanDate: '2026-11-18',
    dueDate: '2026-12-02',
    status: 'مرتجعة',
  },
];

export const CATEGORY_DISTRIBUTION = [
  { name: 'الأدب العربي', count: 380, percent: 30 },
  { name: 'علوم الحاسوب والتقنية', count: 310, percent: 25 },
  { name: 'التاريخ والاجتماع', count: 295, percent: 24 },
  { name: 'التراجم والعلوم الإنسانية', count: 263, percent: 21 },
];
