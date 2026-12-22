import { useLanguage } from '../hooks/useLanguage';
import { Icon } from './Icons';

function getTodayFormatted(language) {
  const locale = language === 'en' ? 'en-US' : 'ar-EG';
  try {
    return new Intl.DateTimeFormat(locale, {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    }).format(new Date());
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

export function WelcomeBanner({ user, libraryName, onNavigate }) {
  const { language, t } = useLanguage();
  const todayLabel = getTodayFormatted(language);

  return (
    <section className="hero-banner" aria-label={t.hero.ariaLabel}>
      <div
        className="hero-banner__shape hero-banner__shape--orb"
        aria-hidden="true"
      />
      <div
        className="hero-banner__shape hero-banner__shape--prism"
        aria-hidden="true"
      />
      <div
        className="hero-banner__shape hero-banner__shape--hex"
        aria-hidden="true"
      />
      <div
        className="hero-banner__shape hero-banner__shape--ring-2"
        aria-hidden="true"
      />
      <div
        className="hero-banner__shape hero-banner__shape--grid"
        aria-hidden="true"
      />

      <div className="hero-banner__content">
        <div className="hero-banner__pill">
          <Icon name="sparkles" className="hero-banner__pill-icon" />
          <span>{libraryName || t.libraryNameFallback}</span>
        </div>

        <h2 className="hero-banner__title">
          {t.hero.welcomePrefix} {user?.full_name || t.hero.defaultAdmin}
        </h2>
        <p className="hero-banner__subtitle">
          <Icon name="calendar" className="hero-banner__date-icon" />
          <span>
            {todayLabel} — {t.hero.subtitleSuffix}
          </span>
        </p>

        <div className="hero-banner__actions">
          <button
            type="button"
            className="hero-banner__icon-btn hero-banner__icon-btn--primary"
            onClick={() => onNavigate('books')}
            data-tooltip={t.hero.manageBooks}
            aria-label={t.hero.manageBooks}
          >
            <Icon name="books" className="hero-banner__btn-icon" />
          </button>
          <button
            type="button"
            className="hero-banner__icon-btn"
            onClick={() => onNavigate('loans')}
            data-tooltip={t.hero.loans}
            aria-label={t.hero.loans}
          >
            <Icon name="loans" className="hero-banner__btn-icon" />
          </button>
          <button
            type="button"
            className="hero-banner__icon-btn"
            onClick={() => onNavigate('reports')}
            data-tooltip={t.hero.reports}
            aria-label={t.hero.reports}
          >
            <Icon name="reports" className="hero-banner__btn-icon" />
          </button>
        </div>
      </div>

      <div className="hero-banner__showcase" aria-hidden="true">
        <div className="hero-banner__orbit-ring" />
        <div className="hero-banner__3d-pedestal">
          <Icon name="library" className="hero-banner__showcase-icon" />
        </div>
        <div className="hero-banner__satellite hero-banner__satellite--books">
          <Icon name="books" className="hero-banner__satellite-icon" />
        </div>
        <div className="hero-banner__satellite hero-banner__satellite--sparkles">
          <Icon name="sparkles" className="hero-banner__satellite-icon" />
        </div>
        <div className="hero-banner__satellite hero-banner__satellite--spark">
          <Icon name="award" className="hero-banner__satellite-icon" />
        </div>
      </div>
    </section>
  );
}
