import { useMemo, useState } from 'react';
import { useLanguage } from '../hooks/useLanguage';
import { Icon } from './Icons';

function toLocalIsoDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function SystemAlertsBar({
  settings,
  loans,
  activeSection,
  onNavigate,
}) {
  const { t } = useLanguage();
  const [{ todayIso, soonIso }] = useState(() => {
    const now = new Date();
    const soonDate = new Date(now);
    soonDate.setDate(soonDate.getDate() + 3);
    return {
      todayIso: toLocalIsoDate(now),
      soonIso: toLocalIsoDate(soonDate),
    };
  });

  const { overdueCount, dueSoonCount } = useMemo(() => {
    if (!Array.isArray(loans) || loans.length === 0) {
      return { overdueCount: 0, dueSoonCount: 0 };
    }

    let overdue = 0;
    let dueSoon = 0;

    for (const loan of loans) {
      if (loan.status === 'مرتجعة') continue;
      if (loan.status === 'مستحقة' || (loan.dueDate && loan.dueDate < todayIso)) {
        overdue += 1;
      } else if (loan.dueDate && loan.dueDate >= todayIso && loan.dueDate <= soonIso) {
        dueSoon += 1;
      }
    }

    return { overdueCount: overdue, dueSoonCount: dueSoon };
  }, [loans, todayIso, soonIso]);

  const showMaintenance = Boolean(settings?.maintenanceMode);
  const showReminders =
    settings?.enableDueReminders !== false &&
    (overdueCount > 0 || dueSoonCount > 0) &&
    (activeSection === 'dashboard' || activeSection === 'loans');

  if (!showMaintenance && !showReminders) {
    return null;
  }

  return (
    <div className="system-alerts-stack no-print">
      {showMaintenance && (
        <div
          className="system-alert-banner system-alert-banner--maintenance"
          role="status"
        >
          <div className="system-alert-banner__lead">
            <span className="system-alert-banner__icon-box" aria-hidden="true">
              <Icon name="alert-triangle" className="btn-icon-svg" />
            </span>
            <div className="system-alert-banner__text">
              <strong className="system-alert-banner__title">
                {t.systemAlerts.maintenanceTitle}
              </strong>
              <p className="system-alert-banner__desc">
                {t.systemAlerts.maintenanceDesc}
              </p>
            </div>
          </div>
        </div>
      )}

      {showReminders && (
        <div
          className="system-alert-banner system-alert-banner--reminders"
          role="status"
        >
          <div className="system-alert-banner__lead">
            <span className="system-alert-banner__icon-box" aria-hidden="true">
              <Icon name="clock" className="btn-icon-svg" />
            </span>
            <div className="system-alert-banner__text">
              <strong className="system-alert-banner__title">
                {t.systemAlerts.remindersTitle}
              </strong>
              <p className="system-alert-banner__desc">
                {t.systemAlerts.remindersSummary(overdueCount, dueSoonCount)}
              </p>
            </div>
          </div>

          {activeSection !== 'loans' && (
            <button
              type="button"
              className="btn-icon-tool"
              onClick={() => onNavigate('loans')}
              data-tooltip={t.systemAlerts.viewLoansTooltip}
              aria-label={t.systemAlerts.viewLoansTooltip}
            >
              <Icon name="loans" className="btn-icon-svg" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
