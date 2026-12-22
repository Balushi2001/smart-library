import { NAV_ITEMS } from '../data/mockData';
import { useLanguage } from '../hooks/useLanguage';
import { Icon } from './Icons';

function getInitials(fullName = '', fallback = 'م') {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return fallback;
  if (parts.length === 1) return parts[0].slice(0, 2);
  return `${parts[0][0]}${parts[1][0]}`;
}

export function Sidebar({
  activeSection,
  onSelectSection,
  isOpen,
  onClose,
  libraryName,
  user,
  hasPermission,
  onOpenMyAccount,
  onLogout,
}) {
  const { t } = useLanguage();
  const roleLabel = t.roles[user?.role] || user?.role || t.common.userFallback;
  const visibleNavItems = NAV_ITEMS.filter(
    (item) =>
      (!item.permission || hasPermission?.(item.permission)) &&
      (!item.roles || item.roles.includes(user?.role)) &&
      (!item.excludeRoles || !item.excludeRoles.includes(user?.role))
  );

  return (
    <>
      {isOpen && (
        <div
          className="sidebar-backdrop"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={`sidebar ${isOpen ? 'sidebar--open' : ''}`}
        aria-label={t.header.mainNavAria}
      >
        <div className="sidebar__orb sidebar__orb--top" aria-hidden="true" />
        <div className="sidebar__orb sidebar__orb--bottom" aria-hidden="true" />
        <div className="sidebar__brand">
          <div className="sidebar__logo" aria-hidden="true">
            <Icon name="library" />
          </div>
          <div className="sidebar__brand-text">
            <span className="sidebar__title">
              {libraryName || t.libraryNameFallback}
            </span>
            <span className="sidebar__subtitle">{t.systemSubtitle}</span>
          </div>
          <button
            type="button"
            className="sidebar__close-btn"
            onClick={onClose}
            aria-label={t.header.closeSidebar}
          >
            <Icon name="close" />
          </button>
        </div>

        <nav className="sidebar__nav">
          <p className="sidebar__group-label">{t.mainMenu}</p>
          <ul className="sidebar__list">
            {visibleNavItems.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    className={`sidebar__link ${isActive ? 'sidebar__link--active' : ''}`}
                    onClick={() => {
                      onSelectSection(item.id);
                      onClose();
                    }}
                    aria-current={isActive ? 'page' : undefined}
                  >
                    <Icon name={item.icon} className="sidebar__link-icon" />
                    <span>{t.nav[item.id] || item.label}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="sidebar__footer">
          {user && (
            <div className="sidebar__user-card">
              <button
                type="button"
                className="sidebar__user-row sidebar__user-row--btn"
                onClick={() => {
                  onClose();
                  onOpenMyAccount?.();
                }}
                title={t.header.profileAria}
              >
                <div className="sidebar__user-avatar" aria-hidden="true">
                  {getInitials(user.full_name, t.common.userInitialFallback)}
                </div>
                <div className="sidebar__user-meta">
                  <p className="sidebar__user-name">{user.full_name}</p>
                  <p className="sidebar__user-role">
                    {roleLabel} • {t.common.editAccountSuffix}
                  </p>
                </div>
              </button>
              <button
                type="button"
                className="sidebar__logout-btn"
                onClick={() => {
                  onClose();
                  onLogout();
                }}
              >
                <Icon name="logout" className="sidebar__logout-icon" />
                <span>{t.common.logout}</span>
              </button>
            </div>
          )}
        </div>
      </aside>
    </>
  );
}
