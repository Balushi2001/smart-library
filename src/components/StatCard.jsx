import { Icon } from './Icons';

export function StatCard({ title, value, note, tone = 'primary', icon }) {
  const formattedValue =
    typeof value === 'number'
      ? new Intl.NumberFormat('en-US').format(value)
      : value;

  return (
    <article className={`stat-card stat-card--${tone}`}>
      <div className="stat-card__facet" aria-hidden="true" />
      <div className="stat-card__ring" aria-hidden="true" />
      <div className="stat-card__top">
        <div className="stat-card__meta">
          <p className="stat-card__title">{title}</p>
          <p className="stat-card__value">{formattedValue}</p>
        </div>
        <div className="stat-card__icon" aria-hidden="true">
          <Icon name={icon} />
        </div>
      </div>
      {note && <p className="stat-card__note">{note}</p>}
    </article>
  );
}
