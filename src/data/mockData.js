export const NAV_ITEMS = [
  { id: 'dashboard', label: 'لوحة التحكم', icon: 'dashboard' },
  { id: 'books', label: 'الكتب', icon: 'books' },
  { id: 'borrowers', label: 'المستعيرون', icon: 'users' },
  { id: 'loans', label: 'عمليات الإعارة', icon: 'loans' },
  { id: 'reports', label: 'التقارير', icon: 'reports' },
  {
    id: 'users',
    label: 'إدارة المستخدمين والصلاحيات',
    icon: 'shield',
    permission: 'can_manage_users',
  },
  {
    id: 'auditLogs',
    label: 'سجل النشاط',
    icon: 'activity',
    permission: 'can_manage_users',
  },
  {
    id: 'trash',
    label: 'الأرشيف / سلة المهملات',
    icon: 'trash',
    roles: ['super_admin'],
  },
  {
    id: 'settings',
    label: 'الإعدادات',
    icon: 'settings',
    excludeRoles: ['viewer'],
  },
];
