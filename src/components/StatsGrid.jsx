import { StatCard } from './StatCard';

export function StatsGrid({ stats }) {
  return (
    <section className="stats-grid" aria-label="المؤشرات الإحصائية">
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
  );
}
