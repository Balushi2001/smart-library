import { useTheme } from '../hooks/useTheme';
import { useLanguage } from '../hooks/useLanguage';
import { Icon } from './Icons';
import { LanguageToggle } from './LanguageToggle';
import { NotificationsMenu } from './NotificationsMenu';

function getInitials(fullName = '', fallback = 'م') {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return fallback;
  if (parts.length === 1) return parts[0].slice(0, 2);
  return `${parts[0][0]}${parts[1][0]}`;
}

export function Header({
  libraryName,
  title,
  subtitle,
  searchQuery,
  onSearchChange,
  onOpenSidebar,
  user,
  onOpenMyAccount,
  onLogout,
  notificationsProps,
}) {
  const { isDark, toggleTheme } = useTheme();
  const { t } = useLanguage();
  const roleLabel = t.roles[user?.role] || user?.role || t.common.userFallback;

  return (
    <header className="topbar">
      <div className="topbar__right">
        <button
          type="button"
          className="topbar__menu-btn"
          onClick={onOpenSidebar}
          aria-label={t.header.openSidebar}
        >
          <Icon name="menu" />
        </button>

        <div className="topbar__brand-badge" aria-hidden="true">
          <Icon name="library" />
        </div>

        <div className="topbar__heading">
          <div className="topbar__title-row">
            {libraryName && (
              <span className="topbar__brand-tag">{libraryName}</span>
            )}
            <h1 className="topbar__title">{title}</h1>
          </div>
          <p className="topbar__subtitle">{subtitle}</p>
        </div>
      </div>

      <div className="topbar__left">
        <label className="topbar__search" aria-label={t.header.searchLabel}>
          <Icon name="search" className="topbar__search-icon" />
          <input
            type="search"
            value={searchQuery}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder={t.header.searchPlaceholder}
            className="topbar__search-input"
          />
        </label>

        <LanguageToggle />

        {notificationsProps && <NotificationsMenu {...notificationsProps} />}

        <button
          type="button"
          className="btn-icon-tool theme-toggle-btn"
          onClick={toggleTheme}
          data-tooltip={isDark ? t.common.themeToLight : t.common.themeToDark}
          aria-label={isDark ? t.common.themeToLight : t.common.themeToDark}
          aria-pressed={isDark}
        >
          <Icon
            name={isDark ? 'sun' : 'moon'}
            className="theme-toggle-btn__icon"
          />
        </button>

        <button
          type="button"
          className="topbar__profile topbar__profile--btn"
          onClick={onOpenMyAccount}
          title={t.header.profileTooltip}
          aria-label={t.header.profileAria}
        >
          <div className="topbar__avatar" aria-hidden="true">
            {getInitials(user?.full_name, t.common.userInitialFallback)}
          </div>
          <div className="topbar__profile-info">
            <span className="topbar__profile-name">
              {user?.full_name || t.common.userFallback}
            </span>
            <span className="topbar__profile-role">{roleLabel}</span>
          </div>
        </button>

        <button
          type="button"
          className="btn-icon-danger topbar__logout-btn"
          onClick={onLogout}
          data-tooltip={t.common.logout}
          aria-label={t.common.logout}
        >
          <Icon name="logout" className="btn-icon-svg" />
        </button>
      </div>
    </header>
  );
}
