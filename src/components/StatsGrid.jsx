import { useLanguage } from '../hooks/useLanguage';
import { Icon } from './Icons';
import { StatCard } from './StatCard';

export function StatsGrid({ stats, className = '', error = null, onRetry = null }) {
  const { language, t } = useLanguage();
  const isEn = language === 'en';

  return (
    <div className="stats-section-wrap">
      {error && (
        <div className="partial-error-banner" role="alert">
          <div className="partial-error-banner__lead">
            <Icon name="alert-triangle" className="btn-action__icon" />
            <span>{error}</span>
          </div>
          {onRetry && (
            <button
              type="button"
              className="btn-secondary btn-with-icon partial-error-banner__btn"
              onClick={onRetry}
            >
              <Icon name="refresh" className="btn-action__icon" />
              <span>{t.common.retry || (isEn ? 'Retry' : 'إعادة المحاولة')}</span>
            </button>
          )}
        </div>
      )}

      <section
        className={`stats-grid ${className}`.trim()}
        aria-label={isEn ? 'Statistics indicators' : 'المؤشرات الإحصائية'}
      >
        {stats.map((stat) => (
          <StatCard
            key={stat.id}
            title={stat.title}
            value={stat.value}
            note={stat.note}
            tone={stat.tone}
            icon={stat.icon}
          />
        ))}
      </section>
    </div>
  );
}
