import { Icon } from './Icons';

export function Header({
  title,
  subtitle,
  searchQuery,
  onSearchChange,
  onOpenSidebar,
}) {
  return (
    <header className="topbar">
      <div className="topbar__right">
        <button
          type="button"
          className="topbar__menu-btn"
          onClick={onOpenSidebar}
          aria-label="فتح القائمة الجانبية"
        >
          <Icon name="menu" />
        </button>

        <div className="topbar__heading">
          <h1 className="topbar__title">{title}</h1>
          <p className="topbar__subtitle">{subtitle}</p>
        </div>
      </div>

      <div className="topbar__left">
        <label className="topbar__search" aria-label="بحث سريع في الكتب">
          <Icon name="search" className="topbar__search-icon" />
          <input
            type="search"
            value={searchQuery}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="ابحث عن كتاب أو مؤلف..."
            className="topbar__search-input"
          />
        </label>

        <div className="topbar__profile" aria-label="حساب أمين المكتبة">
          <div className="topbar__avatar" aria-hidden="true">
            أم
          </div>
          <div className="topbar__profile-info">
            <span className="topbar__profile-name">أمين المكتبة</span>
            <span className="topbar__profile-role">مدير النظام</span>
          </div>
        </div>
      </div>
    </header>
  );
}
