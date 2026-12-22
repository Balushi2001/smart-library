import { useEffect, useRef, useState } from 'react';
import { useLanguage } from '../hooks/useLanguage';
import { Icon } from './Icons';

function parseUtcTimestamp(rawTimestamp) {
  if (!rawTimestamp) return NaN;
  const text = String(rawTimestamp).trim();
  if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(text)) {
    return Date.parse(`${text.replace(' ', 'T')}Z`);
  }
  return Date.parse(text);
}

function formatRelativeTime(createdAt, referenceNow, isEn) {
  const createdMs = parseUtcTimestamp(createdAt);
  if (!Number.isFinite(createdMs)) return '';

  const diffSeconds = Math.max(0, Math.floor((referenceNow - createdMs) / 1000));
  if (diffSeconds < 60) {
    return isEn ? 'Just now' : 'الآن';
  }

  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) {
    if (isEn) return `${diffMinutes}m ago`;
    if (diffMinutes === 1) return 'منذ دقيقة';
    if (diffMinutes === 2) return 'منذ دقيقتين';
    return diffMinutes <= 10
      ? `منذ ${diffMinutes} دقائق`
      : `منذ ${diffMinutes} دقيقة`;
  }

  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) {
    if (isEn) return `${diffHours}h ago`;
    if (diffHours === 1) return 'منذ ساعة';
    if (diffHours === 2) return 'منذ ساعتين';
    if (diffHours <= 6) return `منذ ${diffHours} ساعات`;
    return 'اليوم';
  }

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) {
    return isEn ? 'Yesterday' : 'أمس';
  }
  if (diffDays < 7) {
    return isEn ? `${diffDays}d ago` : `منذ ${diffDays} أيام`;
  }

  return new Date(createdMs).toLocaleDateString(isEn ? 'en-US' : 'ar-SA', {
    month: 'short',
    day: 'numeric',
  });
}

function getTypeIconName(type) {
  switch (type) {
    case 'success':
      return 'check-circle';
    case 'warning':
    case 'danger':
      return 'alert-triangle';
    case 'info':
    default:
      return 'info';
  }
}

export function NotificationsMenu({
  notifications = [],
  unreadCount = 0,
  isLoading = false,
  error = null,
  onRetry = null,
  referenceNow,
  onOpenMenu,
  onMarkAsRead,
  onMarkAllAsRead,
}) {
  const { language } = useLanguage();
  const isEn = language === 'en';
  const [isOpen, setIsOpen] = useState(false);
  const [isMarkingAll, setIsMarkingAll] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return undefined;

    const handleMouseDown = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const handleToggle = () => {
    const nextOpen = !isOpen;
    setIsOpen(nextOpen);
    if (nextOpen) {
      onOpenMenu?.();
    }
  };

  const handleMarkAll = async () => {
    if (unreadCount === 0 || isMarkingAll) return;
    setIsMarkingAll(true);
    try {
      await onMarkAllAsRead();
    } finally {
      setIsMarkingAll(false);
    }
  };

  const badgeText = unreadCount > 99 ? '99+' : String(unreadCount);

  return (
    <div className="notifications-menu" ref={containerRef}>
      <button
        type="button"
        className={`btn-icon-tool notifications-bell-btn ${isOpen ? 'notifications-bell-btn--active' : ''}`}
        onClick={handleToggle}
        data-tooltip={isEn ? 'Notifications' : 'الإشعارات'}
        aria-label={isEn ? 'Notifications' : 'الإشعارات'}
        aria-haspopup="menu"
        aria-expanded={isOpen}
      >
        <Icon name="bell" className="btn-icon-svg" />
        {unreadCount > 0 && (
          <span className="notifications-badge" aria-live="polite">
            {badgeText}
          </span>
        )}
      </button>

      {isOpen && (
        <div
          className="notifications-dropdown"
          role="menu"
          aria-label={isEn ? 'Notifications list' : 'قائمة الإشعارات'}
        >
          <div className="notifications-dropdown__header">
            <div className="notifications-dropdown__title-wrap">
              <h3 className="notifications-dropdown__title">
                {isEn ? 'Notifications' : 'الإشعارات'}
              </h3>
              {unreadCount > 0 && (
                <span className="notifications-dropdown__count">
                  {unreadCount}
                </span>
              )}
            </div>

            <button
              type="button"
              className="notifications-mark-all-btn"
              onClick={handleMarkAll}
              disabled={unreadCount === 0 || isMarkingAll}
            >
              {isMarkingAll
                ? isEn
                  ? 'Updating...'
                  : 'جاري التحديد...'
                : isEn
                  ? 'Mark all as read'
                  : 'تحديد الكل كمقروء'}
            </button>
          </div>

          <div className="notifications-dropdown__body">
            {error && (
              <div className="notifications-error-bar" role="alert">
                <div className="notifications-error-bar__text">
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
                    <span>{isEn ? 'Retry' : 'إعادة المحاولة'}</span>
                  </button>
                )}
              </div>
            )}
            {isLoading && notifications.length === 0 ? (
              <div className="notifications-empty">
                {isEn ? 'Loading notifications...' : 'جاري تحميل الإشعارات...'}
              </div>
            ) : notifications.length === 0 ? (
              <div className="notifications-empty">
                {isEn ? 'No notifications yet.' : 'لا توجد إشعارات حالياً.'}
              </div>
            ) : (
              notifications.map((item) => {
                const typeClass = ['info', 'warning', 'success', 'danger'].includes(
                  item.type
                )
                  ? item.type
                  : 'info';

                return (
                  <button
                    key={item.id}
                    type="button"
                    role="menuitem"
                    className={`notification-item ${
                      !item.isRead ? 'notification-item--unread' : ''
                    }`}
                    onClick={() => {
                      if (!item.isRead) {
                        onMarkAsRead(item.id);
                      }
                    }}
                  >
                    <span
                      className={`notification-item__icon notification-item__icon--${typeClass}`}
                      aria-hidden="true"
                    >
                      <Icon
                        name={getTypeIconName(typeClass)}
                        className="notification-item__svg"
                      />
                    </span>

                    <div className="notification-item__content">
                      <div className="notification-item__top">
                        <strong className="notification-item__title">
                          {item.title}
                        </strong>
                        <span className="notification-item__time">
                          {formatRelativeTime(item.createdAt, referenceNow, isEn)}
                        </span>
                      </div>
                      <p className="notification-item__message">
                        {item.message}
                      </p>
                    </div>

                    {!item.isRead && (
                      <span
                        className="notification-item__dot"
                        aria-label={isEn ? 'Unread' : 'غير مقروء'}
                      />
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
