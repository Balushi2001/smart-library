import { useMemo } from 'react';
import { useLanguage } from '../hooks/useLanguage';
import { Icon } from '../components/Icons';

const ACTION_FILTERS = ['ALL', 'CREATE', 'UPDATE', 'DELETE', 'LOGIN', 'ROLE_CHANGE'];

function getActionMeta(action, isEn) {
  switch (action) {
    case 'CREATE':
      return {
        label: isEn ? 'CREATE' : 'إضافة',
        badgeClass: 'audit-badge--create',
      };
    case 'UPDATE':
      return {
        label: isEn ? 'UPDATE' : 'تعديل',
        badgeClass: 'audit-badge--update',
      };
    case 'DELETE':
      return {
        label: isEn ? 'DELETE' : 'حذف',
        badgeClass: 'audit-badge--delete',
      };
    case 'LOGIN':
      return {
        label: isEn ? 'LOGIN' : 'تسجيل دخول',
        badgeClass: 'audit-badge--login',
      };
    case 'ROLE_CHANGE':
      return {
        label: isEn ? 'ROLE CHANGE' : 'تغيير صلاحية',
        badgeClass: 'audit-badge--role',
      };
    default:
      return {
        label: action,
        badgeClass: 'audit-badge--login',
      };
  }
}

function getEntityLabel(entityType, isEn) {
  const labels = isEn
    ? {
        book: 'Book',
        member: 'Member',
        loan: 'Loan',
        user: 'User',
        settings: 'Settings',
        auth: 'Auth',
        backup: 'Database Backup',
      }
    : {
        book: 'كتاب',
        member: 'مستعير',
        loan: 'إعارة',
        user: 'مستخدم',
        settings: 'الإعدادات',
        auth: 'المصادقة',
        backup: 'نسخة احتياطية',
      };
  return labels[entityType] || entityType;
}

function formatDateTime(rawDate, isEn) {
  if (!rawDate) return '-';
  const text = String(rawDate).trim();
  const normalized = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(text)
    ? `${text.replace(' ', 'T')}Z`
    : text;
  const parsed = new Date(normalized);
  if (Number.isNaN(parsed.getTime())) return text;
  return parsed.toLocaleString(isEn ? 'en-US' : 'ar-SA', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

function buildPageNumbers(currentPage, totalPages) {
  if (totalPages <= 1) return totalPages === 1 ? [1] : [];
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, idx) => idx + 1);
  }
  const pages = [1];
  const start = Math.max(2, currentPage - 1);
  const end = Math.min(totalPages - 1, currentPage + 1);
  if (start > 2) pages.push('ellipsis-start');
  for (let p = start; p <= end; p += 1) pages.push(p);
  if (end < totalPages - 1) pages.push('ellipsis-end');
  pages.push(totalPages);
  return pages;
}

export function AuditLogsPage({
  logs,
  totalCount,
  totalPages,
  currentPage,
  limit = 15,
  isLoading,
  error,
  searchQuery,
  onSearchChange,
  actionFilter,
  onActionFilterChange,
  onPageChange,
  onResetFilters,
  onRetry,
}) {
  const { language, t } = useLanguage();
  const isEn = language === 'en';

  const startIndex = totalCount === 0 ? 0 : (currentPage - 1) * limit + 1;
  const endIndex = totalCount === 0 ? 0 : Math.min(currentPage * limit, totalCount);

  const pageItems = useMemo(
    () => buildPageNumbers(currentPage, totalPages),
    [currentPage, totalPages]
  );

  const hasFilters = searchQuery.trim() !== '' || actionFilter !== 'ALL';

  return (
    <section className="panel" aria-labelledby="audit-logs-heading">
      <div className="panel__header">
        <div>
          <h2 id="audit-logs-heading" className="panel__title">
            {isEn ? 'Audit & Activity Log' : 'سجل النشاط والتدقيق'}
          </h2>
          <p className="panel__subtitle">
            {totalCount > 0
              ? isEn
                ? `Showing ${startIndex}-${endIndex} of ${totalCount} recorded operations`
                : `عرض ${startIndex}-${endIndex} من أصل ${totalCount} عملية موثقة`
              : isEn
                ? 'Chronological record of sensitive system events'
                : 'توثيق زمني مرتب من الأحدث للأقدم لجميع العمليات الحساسة'}
          </p>
        </div>

        <div className="panel__actions">
          <div className="filter-pills" role="group" aria-label={isEn ? 'Filter by action type' : 'تصفية حسب نوع العملية'}>
            {ACTION_FILTERS.map((actionKey) => {
              const label =
                actionKey === 'ALL'
                  ? isEn
                    ? 'All'
                    : 'الكل'
                  : getActionMeta(actionKey, isEn).label;
              return (
                <button
                  key={actionKey}
                  type="button"
                  className={`filter-pill ${actionFilter === actionKey ? 'filter-pill--active' : ''}`}
                  onClick={() => onActionFilterChange(actionKey)}
                >
                  {label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            className="btn-icon-tool"
            onClick={onRetry}
            disabled={isLoading}
            data-tooltip={t.common.refresh}
            aria-label={t.common.refresh}
          >
            <Icon
              name="refresh"
              className={`btn-icon-svg ${isLoading ? 'icon-spin' : ''}`}
            />
          </button>
        </div>
      </div>

      <div className="table-toolbar">
        <label className="table-search">
          <Icon name="search" className="table-search__icon" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={
              isEn
                ? 'Search by username, entity, ID, or details...'
                : 'ابحث باسم المستخدم أو الكيان أو التفاصيل...'
            }
            className="table-search__input"
          />
          {searchQuery && (
            <button
              type="button"
              className="table-search__clear"
              onClick={() => onSearchChange('')}
              aria-label={t.common.clearSearch}
            >
              <Icon name="close" />
            </button>
          )}
        </label>

        {hasFilters && (
          <button
            type="button"
            className="btn-secondary btn-with-icon"
            onClick={onResetFilters}
          >
            <Icon name="reset" className="btn-action__icon" />
            <span>{isEn ? 'Reset Filters' : 'إعادة تعيين الفلاتر'}</span>
          </button>
        )}
      </div>

      {isLoading && logs.length === 0 ? (
        <div className="panel-state" role="status" aria-live="polite">
          <span className="spinner" aria-hidden="true" />
          <p className="panel-state__title">
            {isEn ? 'Loading audit logs...' : 'جاري تحميل سجل النشاط...'}
          </p>
        </div>
      ) : error ? (
        <div className="panel-state panel-state--error" role="alert">
          <p className="panel-state__title">
            {isEn ? 'Could not load audit logs' : 'تعذر تحميل سجل النشاط'}
          </p>
          <p className="panel-state__desc">{error}</p>
          <button
            type="button"
            className="btn-primary btn-with-icon"
            onClick={onRetry}
          >
            <Icon name="refresh" className="btn-action__icon" />
            <span>{t.common.retry}</span>
          </button>
        </div>
      ) : (
        <>
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">#</th>
                  <th scope="col">{isEn ? 'User' : 'المستخدم'}</th>
                  <th scope="col">{isEn ? 'Action' : 'العملية'}</th>
                  <th scope="col">{isEn ? 'Entity' : 'الكيان'}</th>
                  <th scope="col">{isEn ? 'Details' : 'التفاصيل'}</th>
                  <th scope="col">{isEn ? 'Timestamp' : 'التاريخ والوقت'}</th>
                </tr>
              </thead>
              <tbody>
                {logs.length > 0 ? (
                  logs.map((item) => {
                    const meta = getActionMeta(item.action, isEn);
                    return (
                      <tr key={item.id}>
                        <td className="data-table__index">#{item.id}</td>
                        <td>
                          <span className="user-username" dir="ltr">
                            @{item.username}
                          </span>
                        </td>
                        <td>
                          <span className={`audit-badge ${meta.badgeClass}`}>
                            {meta.label}
                          </span>
                        </td>
                        <td>
                          <span className="category-chip">
                            <span>{getEntityLabel(item.entityType, isEn)}</span>
                            {item.entityId && <strong>#{item.entityId}</strong>}
                          </span>
                        </td>
                        <td className="audit-details-cell">
                          {item.details || '-'}
                        </td>
                        <td className="audit-time-cell">
                          {formatDateTime(item.createdAt, isEn)}
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={6} className="data-table__empty">
                      <div className="empty-state-box">
                        <Icon name="search" className="empty-state-box__icon" />
                        <p className="empty-state-box__title">
                          {isEn
                            ? 'No matching audit records found.'
                            : 'لا توجد سجلات نشاط مطابقة حالياً.'}
                        </p>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {totalCount > 0 && (
            <div className="pagination-bar">
              <span className="pagination-bar__summary">
                {isEn
                  ? `Showing ${startIndex}-${endIndex} of ${totalCount}`
                  : `عرض ${startIndex}-${endIndex} من أصل ${totalCount} سجل`}
              </span>

              <div className="pagination-bar__controls">
                <button
                  type="button"
                  className="pagination-btn"
                  onClick={() => onPageChange(Math.max(1, currentPage - 1))}
                  disabled={currentPage <= 1 || isLoading}
                >
                  {isEn ? 'Previous' : 'السابق'}
                </button>

                {pageItems.map((item) =>
                  typeof item === 'string' ? (
                    <span key={item} className="pagination-ellipsis">
                      ...
                    </span>
                  ) : (
                    <button
                      key={item}
                      type="button"
                      className={`pagination-page-btn ${item === currentPage ? 'pagination-page-btn--active' : ''}`}
                      onClick={() => onPageChange(item)}
                      disabled={item === currentPage || isLoading}
                    >
                      {item}
                    </button>
                  )
                )}

                <button
                  type="button"
                  className="pagination-btn"
                  onClick={() =>
                    onPageChange(Math.min(totalPages, currentPage + 1))
                  }
                  disabled={currentPage >= totalPages || totalPages === 0 || isLoading}
                >
                  {isEn ? 'Next' : 'التالي'}
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
}
