import { useLanguage } from '../hooks/useLanguage';
import { Icon } from './Icons';

export function LanguageToggle({ className = '' }) {
  const { language, setLanguage, t } = useLanguage();

  return (
    <div
      className={`lang-switcher ${className}`.trim()}
      role="group"
      aria-label={t.common.langGroupAria}
    >
      <span className="lang-switcher__icon-wrap" aria-hidden="true">
        <Icon name="globe" className="lang-switcher__icon" />
      </span>
      <button
        type="button"
        className={`lang-switcher__btn ${
          language === 'ar' ? 'lang-switcher__btn--active' : ''
        }`}
        onClick={() => setLanguage('ar')}
        aria-pressed={language === 'ar'}
        title="العربية"
      >
        العربية
      </button>
      <button
        type="button"
        className={`lang-switcher__btn ${
          language === 'en' ? 'lang-switcher__btn--active' : ''
        }`}
        onClick={() => setLanguage('en')}
        aria-pressed={language === 'en'}
        title="English"
      >
        EN
      </button>
    </div>
  );
}
