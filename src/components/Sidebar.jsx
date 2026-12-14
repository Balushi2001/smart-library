import { NAV_ITEMS } from '../data/mockData';
import { Icon } from './Icons';

export function Sidebar({ activeSection, onSelectSection, isOpen, onClose }) {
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
        aria-label="القائمة الرئيسية"
      >
        <div className="sidebar__brand">
          <div className="sidebar__logo" aria-hidden="true">
            <Icon name="library" />
          </div>
          <div className="sidebar__brand-text">
            <span className="sidebar__title">المكتبة الذكية</span>
            <span className="sidebar__subtitle">نظام الإدارة المتكامل</span>
          </div>
          <button
            type="button"
            className="sidebar__close-btn"
            onClick={onClose}
            aria-label="إغلاق القائمة الجانبية"
          >
            <Icon name="close" />
          </button>
        </div>

        <nav className="sidebar__nav">
          <p className="sidebar__group-label">القائمة الرئيسية</p>
          <ul className="sidebar__list">
            {NAV_ITEMS.map((item) => {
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
                    <span>{item.label}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="sidebar__footer">
          <div className="sidebar__status-card">
            <span className="sidebar__status-dot" aria-hidden="true" />
            <div>
              <p className="sidebar__status-title">الوضع التجريبي</p>
              <p className="sidebar__status-desc">بيانات محلية بدون خادم</p>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
