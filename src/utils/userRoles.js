export const USER_ROLE_OPTIONS = [
  { value: 'super_admin', label: 'سوبر أدمن' },
  { value: 'admin', label: 'مدير' },
  { value: 'staff', label: 'موظف' },
  { value: 'viewer', label: 'مشاهد' },
];

export const PERMISSION_OPTIONS = [
  { key: 'can_view', label: 'عرض البيانات والسجلات' },
  { key: 'can_create', label: 'إضافة سجلات جديدة' },
  { key: 'can_edit', label: 'تعديل السجلات الحالية' },
  { key: 'can_delete', label: 'حذف السجلات' },
  { key: 'can_manage_users', label: 'إدارة المستخدمين والصلاحيات' },
];

export const ROLE_DEFAULT_PERMISSIONS = {
  super_admin: {
    can_view: true,
    can_create: true,
    can_edit: true,
    can_delete: true,
    can_manage_users: true,
  },
  admin: {
    can_view: true,
    can_create: true,
    can_edit: true,
    can_delete: true,
    can_manage_users: true,
  },
  staff: {
    can_view: true,
    can_create: true,
    can_edit: true,
    can_delete: false,
    can_manage_users: false,
  },
  viewer: {
    can_view: true,
    can_create: false,
    can_edit: false,
    can_delete: false,
    can_manage_users: false,
  },
};
