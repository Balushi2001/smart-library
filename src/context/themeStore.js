import { createContext } from 'react';

export const THEME_STORAGE_KEY = 'smart_library_theme';

export function getInitialTheme() {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') {
      return saved;
    }
    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-color-scheme: dark)').matches
    ) {
      return 'dark';
    }
  } catch {
    // Fallback to light theme when storage is unavailable
  }
  return 'light';
}

export const ThemeContext = createContext(null);
