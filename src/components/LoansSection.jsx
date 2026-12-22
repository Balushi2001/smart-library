import { useMemo, useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import { useLanguage } from '../hooks/useLanguage';
import { Icon } from './Icons';
import { StatsGrid } from './StatsGrid';
import { LoanFormModal } from './LoanFormModal';
import { ConfirmModal } from './ConfirmModal';

const LOAN_FILTERS = ['الكل', 'جارية', 'مستحقة', 'مرتجعة'];

function getLoanStatusClass(status) {
  switch (status) {
    case 'مرتجعة':
      return 'status-badge--available';
    case 'مستحقة':
      return 'status-badge--overdue';
    case 'جارية':
    default:
      return 'status-badge--active';
  }
}

export function LoansSection({
  loans,
  members,
  availableBooks,
  defaultLoanDays = 14,
  isMaintenanceMode = false,
  isLoading,
  error,
  onRetry,
  onCreateLoan,
  onReturnLoan,
  onDeleteLoan,
  searchQuery,
  onSearchChange,
}) {
  const { hasPermission } = useAuth();
  const { t } = useLanguage();
  const canCreate = hasPermission('can_create');
  const canEdit = hasPermission('can_edit');
  const canDelete = hasPermission('can_delete');
  const hasActions = canEdit || canDelete;

  const [statusFilter, setStatusFilter] = useState('الكل');
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [returningId, setReturningId] = useState(null);
  const [rowError, setRowError] = useState('');
  const [loanToDelete, setLoanToDelete] = useState(null);

  const loanStats = useMemo(() => {
    if (isLoading) {
      return [
        {
          id: 'loans-total',
          title: t.loans.statsTotal,
          value: '...',
          note: t.dashboardStats.readingDb,
          tone: 'primary',
          icon: 'loans',
        },
        {
          id: 'loans-active',
          title: t.loans.statsActive,
          value: '...',
          note: t.dashboardStats.readingDb,
          tone: 'info',
          icon: 'clock',
        },
        {
          id: 'loans-overdue',
          title: t.loans.statsOverdue,
          value: '...',
          note: t.dashboardStats.readingDb,
          tone: 'warning',
          icon: 'books',
        },
        {
          id: 'loans-returned',
          title: t.loans.statsReturned,
          value: '...',
          note: t.dashboardStats.readingDb,
          tone: 'success',
          icon: 'available',
        },
      ];
    }

    if (error) {
      return [
        {
          id: 'loans-total',
          title: t.loans.statsTotal,
          value: '-',
          note: t.dashboardStats.dbError,
          tone: 'primary',
          icon: 'loans',
        },
        {
          id: 'loans-active',
          title: t.loans.statsActive,
          value: '-',
          note: t.dashboardStats.dbError,
          tone: 'info',
          icon: 'clock',
        },
        {
          id: 'loans-overdue',
          title: t.loans.statsOverdue,
          value: '-',
          note: t.dashboardStats.dbError,
          tone: 'warning',
          icon: 'books',
        },
        {
          id: 'loans-returned',
          title: t.loans.statsReturned,
          value: '-',
          note: t.dashboardStats.dbError,
          tone: 'success',
          icon: 'available',
        },
      ];
    }

    const activeCount = loans.filter((loan) => loan.status === 'جارية').length;
    const overdueCount = loans.filter((loan) => loan.status === 'مستحقة').length;
    const returnedCount = loans.filter(
      (loan) => loan.status === 'مرتجعة'
    ).length;

    return [
      {
        id: 'loans-total',
        title: t.loans.statsTotal,
        value: loans.length,
        note: t.loans.statsAvailableBooks(availableBooks.length),
        tone: 'primary',
        icon: 'loans',
      },
      {
        id: 'loans-active',
        title: t.loans.statsActive,
        value: activeCount,
        note: t.loans.statsActiveNote,
        tone: 'info',
        icon: 'clock',
      },
      {
        id: 'loans-overdue',
        title: t.loans.statsOverdue,
        value: overdueCount,
        note:
          overdueCount > 0 ? t.loans.statsOverdueSome : t.loans.statsOverdueNone,
        tone: 'warning',
        icon: 'books',
      },
      {
        id: 'loans-returned',
        title: t.loans.statsReturned,
        value: returnedCount,
        note: t.loans.statsReturnedNote,
        tone: 'success',
        icon: 'available',
      },
    ];
  }, [loans, availableBooks.length, isLoading, error, t.loans, t.dashboardStats]);

  const filteredLoans = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return loans.filter((loan) => {
      const matchesStatus =
        statusFilter === 'الكل' || loan.status === statusFilter;
      const matchesQuery =
        query === '' ||
        loan.bookTitle.toLowerCase().includes(query) ||
        loan.borrowerName.toLowerCase().includes(query);
      return matchesStatus && matchesQuery;
    });
  }, [loans, statusFilter, searchQuery]);

  const handleReturnClick = async (loan) => {
    setReturningId(loan.id);
    setRowError('');
    try {
      await onReturnLoan(loan.id);
    } catch (err) {
      setRowError(err.message || t.loans.returnError);
    } finally {
      setReturningId(null);
    }
  };

  const handleResetFilters = () => {
    setStatusFilter('الكل');
    onSearchChange('');
  };

  const renderSubtitle = () => {
    if (isLoading) return t.loans.loadingSubtitle;
    if (error) return t.loans.errorSubtitle;
    return t.loans.countSubtitle(filteredLoans.length, loans.length);
  };

  return (
    <>
      <StatsGrid stats={loanStats} />

      <section className="panel" aria-labelledby="loans-heading">
        <div className="panel__header">
          <div>
            <h2 id="loans-heading" className="panel__title">
              {t.loans.heading}
            </h2>
            <p className="panel__subtitle">{renderSubtitle()}</p>
          </div>

          <div className="panel__actions">
            <div
              className="filter-pills"
              role="group"
              aria-label={t.loans.filterAria}
            >
              {LOAN_FILTERS.map((option) => (
                <button
                  key={option}
                  type="button"
                  disabled={isLoading || Boolean(error)}
                  className={`filter-pill ${
                    statusFilter === option ? 'filter-pill--active' : ''
                  }`}
                  onClick={() => setStatusFilter(option)}
                >
                  {t.loanStatus[option] || option}
                </button>
              ))}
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

            {canCreate && (
              <button
                type="button"
                className="btn-icon-primary"
                onClick={() => setIsAddOpen(true)}
                disabled={isLoading || Boolean(error) || isMaintenanceMode}
                data-tooltip={
                  isMaintenanceMode
                    ? t.systemAlerts.maintenanceDisabledTooltip
                    : t.loans.addLoan
                }
                aria-label={
                  isMaintenanceMode
                    ? t.systemAlerts.maintenanceDisabledTooltip
                    : t.loans.addLoan
                }
              >
                <Icon name="plus" className="btn-icon-svg" />
              </button>
            )}
          </div>
        </div>

        <div className="panel__toolbar">
          <label className="table-search" aria-label={t.loans.searchAria}>
            <Icon name="search" className="table-search__icon" />
            <input
              type="search"
              value={searchQuery}
              onChange={(event) => onSearchChange(event.target.value)}
              placeholder={t.loans.searchPlaceholder}
              className="table-search__input"
              disabled={isLoading || Boolean(error)}
            />
          </label>
        </div>

        {rowError && (
          <div className="panel__alert" role="alert">
            <span>{rowError}</span>
            <button
              type="button"
              className="btn-icon-tool btn-icon-tool--sm"
              onClick={() => setRowError('')}
              data-tooltip={t.common.hide}
              aria-label={t.common.hide}
            >
              <Icon name="close" className="btn-icon-svg--sm" />
            </button>
          </div>
        )}

        {isLoading ? (
          <div className="panel-state" role="status" aria-live="polite">
            <span className="spinner" aria-hidden="true" />
            <p className="panel-state__title">{t.loans.loadingTitle}</p>
            <p className="panel-state__desc">{t.loans.loadingDesc}</p>
          </div>
        ) : error ? (
          <div className="panel-state panel-state--error" role="alert">
            <p className="panel-state__title">{t.loans.errorTitle}</p>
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
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">{t.loans.colId}</th>
                  <th scope="col">{t.loans.colBook}</th>
                  <th scope="col">{t.loans.colBorrower}</th>
                  <th scope="col">{t.loans.colLoanDate}</th>
                  <th scope="col">{t.loans.colDueDate}</th>
                  <th scope="col">{t.common.status}</th>
                  {hasActions && <th scope="col">{t.common.actions}</th>}
                </tr>
              </thead>
              <tbody>
                {filteredLoans.length > 0 ? (
                  filteredLoans.map((loan) => {
                    const isReturned = loan.status === 'مرتجعة';
                    const isReturningThis = returningId === loan.id;
                    return (
                      <tr key={loan.id}>
                        <td className="data-table__index">LN-{loan.id}</td>
                        <td>
                          <div className="cell-stack">
                            <span className="data-table__book-title">
                              {loan.bookTitle}
                            </span>
                            <span className="cell-stack__sub">
                              {loan.bookAuthor}
                            </span>
                          </div>
                        </td>
                        <td>
                          <div className="cell-stack">
                            <span className="cell-stack__primary">
                              {loan.borrowerName}
                            </span>
                            <span className="cell-stack__sub">
                              {t.membershipType[loan.membershipType] ||
                                loan.membershipType}
                            </span>
                          </div>
                        </td>
                        <td>{loan.loanDate}</td>
                        <td>
                          <div className="cell-stack">
                            <span>{loan.dueDate}</span>
                            {loan.returnDate && (
                              <span className="cell-stack__sub">
                                {t.loans.returnedOn(loan.returnDate)}
                              </span>
                            )}
                          </div>
                        </td>
                        <td>
                          <span
                            className={`status-badge ${getLoanStatusClass(
                              loan.status
                            )}`}
                          >
                            <span
                              className="status-badge__dot"
                              aria-hidden="true"
                            />
                            {t.loanStatus[loan.status] || loan.status}
                          </span>
                        </td>
                        {hasActions && (
                          <td>
                            <div className="table-actions">
                              {!isReturned && canEdit && (
                                <button
                                  type="button"
                                  className="btn-action btn-action--return btn-action--icon-only"
                                  onClick={() => handleReturnClick(loan)}
                                  disabled={isReturningThis}
                                  title={
                                    isReturningThis
                                      ? t.loans.returning
                                      : t.loans.returnBtn
                                  }
                                  aria-label={t.loans.returnAria(loan.bookTitle)}
                                >
                                  {isReturningThis ? (
                                    <span
                                      className="spinner spinner--xs"
                                      aria-hidden="true"
                                    />
                                  ) : (
                                    <Icon
                                      name="check"
                                      className="btn-action__icon"
                                    />
                                  )}
                                </button>
                              )}
                              {canDelete && (
                                <button
                                  type="button"
                                  className="btn-action btn-action--delete btn-action--icon-only"
                                  onClick={() => setLoanToDelete(loan)}
                                  disabled={isReturningThis}
                                  title={t.common.delete}
                                  aria-label={t.loans.deleteAria(loan.bookTitle)}
                                >
                                  <Icon
                                    name="trash"
                                    className="btn-action__icon"
                                  />
                                </button>
                              )}
                            </div>
                          </td>
                        )}
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td
                      colSpan={hasActions ? 7 : 6}
                      className="data-table__empty"
                    >
                      {loans.length === 0 ? (
                        <p>{t.loans.emptyDb}</p>
                      ) : (
                        <>
                          <p>{t.loans.emptyMatch}</p>
                          <button
                            type="button"
                            className="btn-secondary btn-with-icon"
                            onClick={handleResetFilters}
                          >
                            <Icon name="reset" className="btn-action__icon" />
                            <span>{t.common.resetFilters}</span>
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {isAddOpen && canCreate && (
        <LoanFormModal
          availableBooks={availableBooks}
          members={members}
          defaultLoanDays={defaultLoanDays}
          onClose={() => setIsAddOpen(false)}
          onSubmit={async (newLoan) => {
            await onCreateLoan(newLoan);
            handleResetFilters();
          }}
        />
      )}

      {loanToDelete && canDelete && (
        <ConfirmModal
          key={`delete-loan-${loanToDelete.id}`}
          title={t.loans.deleteTitle}
          subtitle={
            loanToDelete.status === 'مرتجعة'
              ? t.loans.deleteSubtitleReturned
              : t.loans.deleteSubtitleActive
          }
          message={
            <>
              {t.loans.deletePrefix}{' '}
              <strong>«{loanToDelete.bookTitle}»</strong>{' '}
              {t.loans.deleteForBorrower}{' '}
              <span>{loanToDelete.borrowerName}</span>
              {t.common.questionMark}
            </>
          }
          loadingLabel={t.common.deleting}
          onClose={() => setLoanToDelete(null)}
          onConfirm={() => onDeleteLoan(loanToDelete.id)}
        />
      )}
    </>
  );
}
