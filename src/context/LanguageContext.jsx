import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  LanguageContext,
  LANGUAGE_STORAGE_KEY,
  getInitialLanguage,
} from './languageStore';
import { TRANSLATIONS } from '../i18n/translations';

export function LanguageProvider({ children }) {
  const [language, setLanguageState] = useState(getInitialLanguage);

  const isArabic = language === 'ar';
  const dir = isArabic ? 'rtl' : 'ltr';

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('lang', language);
    root.setAttribute('dir', dir);
    document.title = TRANSLATIONS[language].appTitle;
    try {
      localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
    } catch {
      // Ignore storage write errors
    }
  }, [language, dir]);

  const setLanguage = useCallback((nextLanguage) => {
    setLanguageState(nextLanguage === 'en' ? 'en' : 'ar');
  }, []);

  const toggleLanguage = useCallback(() => {
    setLanguageState((prev) => (prev === 'ar' ? 'en' : 'ar'));
  }, []);

  const value = useMemo(
    () => ({
      language,
      isArabic,
      isRtl: isArabic,
      dir,
      t: TRANSLATIONS[language],
      setLanguage,
      toggleLanguage,
    }),
    [language, isArabic, dir, setLanguage, toggleLanguage]
  );

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}
