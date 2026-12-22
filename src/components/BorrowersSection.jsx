import { useMemo, useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import { useLanguage } from '../hooks/useLanguage';
import { Icon } from './Icons';
import { MemberFormModal } from './MemberFormModal';
import { ConfirmModal } from './ConfirmModal';

const MEMBER_FILTERS = ['الكل', 'نشط', 'متأخر', 'موقوف'];

function getMemberStatusClass(status) {
  switch (status) {
    case 'نشط':
      return 'status-badge--available';
    case 'موقوف':
      return 'status-badge--overdue';
    case 'متأخر':
    default:
      return 'status-badge--borrowed';
  }
}

export function BorrowersSection({
  members,
  isLoading,
  error,
  onRetry,
  onAddMember,
  onUpdateMember,
  onDeleteMember,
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
  const [formState, setFormState] = useState({ open: false, member: null });
  const [memberToDelete, setMemberToDelete] = useState(null);

  const filteredMembers = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return members.filter((member) => {
      const matchesStatus =
        statusFilter === 'الكل' || member.status === statusFilter;
      const matchesQuery =
        query === '' ||
        member.name.toLowerCase().includes(query) ||
        (member.email && member.email.toLowerCase().includes(query)) ||
        (member.phone && member.phone.toLowerCase().includes(query));
      return matchesStatus && matchesQuery;
    });
  }, [members, statusFilter, searchQuery]);

  const handleResetFilters = () => {
    setStatusFilter('الكل');
    onSearchChange('');
  };

  const handleFormSubmit = async (payload) => {
    if (formState.member) {
      await onUpdateMember(formState.member.id, payload);
    } else {
      await onAddMember(payload);
      handleResetFilters();
    }
  };

  const renderSubtitle = () => {
    if (isLoading) return t.borrowers.loadingSubtitle;
    if (error) return t.borrowers.errorSubtitle;
    return t.borrowers.countSubtitle(filteredMembers.length, members.length);
  };

  return (
    <>
      <section className="panel" aria-labelledby="borrowers-heading">
        <div className="panel__header">
          <div>
            <h2 id="borrowers-heading" className="panel__title">
              {t.borrowers.heading}
            </h2>
            <p className="panel__subtitle">{renderSubtitle()}</p>
          </div>

          <div className="panel__actions">
            <div
              className="filter-pills"
              role="group"
              aria-label={t.borrowers.filterAria}
            >
              {MEMBER_FILTERS.map((option) => (
                <button
                  key={option}
                  type="button"
                  disabled={isLoading || Boolean(error)}
                  className={`filter-pill ${
                    statusFilter === option ? 'filter-pill--active' : ''
                  }`}
                  onClick={() => setStatusFilter(option)}
                >
                  {t.memberStatus[option] || option}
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
                onClick={() => setFormState({ open: true, member: null })}
                disabled={isLoading || Boolean(error)}
                data-tooltip={t.borrowers.addBorrower}
                aria-label={t.borrowers.addBorrower}
              >
                <Icon name="user-plus" className="btn-icon-svg" />
              </button>
            )}
          </div>
        </div>

        <div className="panel__toolbar">
          <label
            className="table-search"
            aria-label={t.borrowers.searchAria}
          >
            <Icon name="search" className="table-search__icon" />
            <input
              type="search"
              value={searchQuery}
              onChange={(event) => onSearchChange(event.target.value)}
              placeholder={t.borrowers.searchPlaceholder}
              className="table-search__input"
              disabled={isLoading || Boolean(error)}
            />
          </label>
        </div>

        {isLoading ? (
          <div className="panel-state" role="status" aria-live="polite">
            <span className="spinner" aria-hidden="true" />
            <p className="panel-state__title">{t.borrowers.loadingTitle}</p>
            <p className="panel-state__desc">{t.borrowers.loadingDesc}</p>
          </div>
        ) : error ? (
          <div className="panel-state panel-state--error" role="alert">
            <p className="panel-state__title">{t.borrowers.errorTitle}</p>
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
                  <th scope="col">{t.borrowers.colCode}</th>
                  <th scope="col">{t.borrowers.colName}</th>
                  <th scope="col">{t.borrowers.colMembership}</th>
                  <th scope="col">{t.borrowers.colActiveLoans}</th>
                  <th scope="col">{t.common.status}</th>
                  {hasActions && <th scope="col">{t.common.actions}</th>}
                </tr>
              </thead>
              <tbody>
                {filteredMembers.length > 0 ? (
                  filteredMembers.map((member) => (
                    <tr key={member.id}>
                      <td className="data-table__index">BR-{member.id}</td>
                      <td>
                        <div className="cell-stack">
                          <span className="data-table__book-title">
                            {member.name}
                          </span>
                          {(member.email || member.phone) && (
                            <span className="cell-stack__sub" dir="ltr">
                              {[member.email, member.phone]
                                .filter(Boolean)
                                .join(' • ')}
                            </span>
                          )}
                        </div>
                      </td>
                      <td>
                        <span className="category-chip">
                          {member.membershipType === 'عضو مميز' && (
                            <Icon name="award" className="chip-icon" />
                          )}
                          <span>
                            {t.membershipType[member.membershipType] ||
                              member.membershipType}
                          </span>
                        </span>
                      </td>
                      <td>{member.activeLoans ?? 0}</td>
                      <td>
                        <span
                          className={`status-badge ${getMemberStatusClass(
                            member.status
                          )}`}
                        >
                          <span
                            className="status-badge__dot"
                            aria-hidden="true"
                          />
                          {t.memberStatus[member.status] || member.status}
                        </span>
                      </td>
                      {hasActions && (
                        <td>
                          <div className="table-actions">
                            {canEdit && (
                              <button
                                type="button"
                                className="btn-action btn-action--edit btn-action--icon-only"
                                onClick={() =>
                                  setFormState({ open: true, member })
                                }
                                title={t.common.edit}
                                aria-label={t.borrowers.editAria(member.name)}
                              >
                                <Icon name="edit" className="btn-action__icon" />
                              </button>
                            )}
                            {canDelete && (
                              <button
                                type="button"
                                className="btn-action btn-action--delete btn-action--icon-only"
                                onClick={() => setMemberToDelete(member)}
                                title={t.common.delete}
                                aria-label={t.borrowers.deleteAria(member.name)}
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
                  ))
                ) : (
                  <tr>
                    <td
                      colSpan={hasActions ? 6 : 5}
                      className="data-table__empty"
                    >
                      {members.length === 0 ? (
                        <p>{t.borrowers.emptyDb}</p>
                      ) : (
                        <>
                          <p>{t.borrowers.emptyMatch}</p>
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

      {formState.open &&
        ((formState.member && canEdit) ||
          (!formState.member && canCreate)) && (
          <MemberFormModal
            key={
              formState.member
                ? `edit-member-${formState.member.id}`
                : 'add-member'
            }
            member={formState.member}
            onClose={() => setFormState({ open: false, member: null })}
            onSubmit={handleFormSubmit}
          />
        )}

      {memberToDelete && canDelete && (
        <ConfirmModal
          key={`delete-member-${memberToDelete.id}`}
          title={t.borrowers.deleteTitle}
          subtitle={
            memberToDelete.activeLoans > 0
              ? t.borrowers.deleteSubtitleWithLoans
              : t.borrowers.deleteSubtitleDefault
          }
          message={
            <>
              {t.borrowers.deletePrefix}{' '}
              <strong>«{memberToDelete.name}»</strong>
              {t.common.questionMark}
            </>
          }
          loadingLabel={t.common.deleting}
          onClose={() => setMemberToDelete(null)}
          onConfirm={() => onDeleteMember(memberToDelete.id)}
        />
      )}
    </>
  );
}
