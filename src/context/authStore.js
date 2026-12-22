import { createContext } from 'react';

export const ROLE_LABELS = {
  super_admin: 'مدير عام النظام',
  admin: 'مدير',
  staff: 'أمين مكتبة',
  viewer: 'مشاهد',
};

export const AuthContext = createContext(null);
