import { createContext } from 'react';

export const LANGUAGE_STORAGE_KEY = 'smart_library_language';

export function getInitialLanguage() {
  try {
    const saved = localStorage.getItem(LANGUAGE_STORAGE_KEY);
    if (saved === 'ar' || saved === 'en') {
      return saved;
    }
  } catch {
    // Fallback to Arabic when storage is unavailable
  }
  return 'ar';
}

export const LanguageContext = createContext(null);
