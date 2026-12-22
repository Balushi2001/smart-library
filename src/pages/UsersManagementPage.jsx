import { useMemo, useState } from 'react';
import { useLanguage } from '../hooks/useLanguage';
import { Icon } from '../components/Icons';
import { StatsGrid } from '../components/StatsGrid';
import { ConfirmModal } from '../components/ConfirmModal';
import { PERMISSION_OPTIONS } from '../utils/userRoles';
import { UserFormModal } from '../components/UserFormModal';
import { ChangePasswordModal } from '../components/ChangePasswordModal';

const ROLE_BADGE_STYLES = {
  super_admin: { icon: 'crown', className: 'role-badge--super-admin' },
  admin: { icon: 'shield', className: 'role-badge--admin' },
  staff: { icon: 'user', className: 'role-badge--staff' },
  viewer: { icon: 'eye', className: 'role-badge--viewer' },
};

export function UsersManagementPage({
  users,
  currentUser,
  isLoading,
  error,
  onRetry,
  onCreateUser,
  onUpdateUser,
  onChangePassword,
  onDeleteUser,
  onOpenMyAccount,
}) {
  const { t } = useLanguage();
  const [searchQuery, setSearchQuery] = useState('');
  const [formState, setFormState] = useState({ open: false, user: null });
  const [passwordTarget, setPasswordTarget] = useState(null);
  const [userToDelete, setUserToDelete] = useState(null);
  const [togglingUserId, setTogglingUserId] = useState(null);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const summaryStats = useMemo(() => {
    if (isLoading) {
      return [
        {
          id: 'users-total',
          title: t.usersPage.totalUsers,
          value: '...',
          note: t.usersPage.noteLoadingDb,
          tone: 'primary',
          icon: 'users',
        },
        {
          id: 'users-active',
          title: t.usersPage.activeAccounts,
          value: '...',
          note: t.usersPage.noteLoadingAuth,
          tone: 'success',
          icon: 'available',
        },
        {
          id: 'users-inactive',
          title: t.usersPage.inactiveAccounts,
          value: '...',
          note: t.usersPage.noteLoadingDisabled,
          tone: 'warning',
          icon: 'clock',
        },
      ];
    }

    const activeCount = users.filter((item) => item.is_active).length;
    const inactiveCount = users.length - activeCount;

    return [
      {
        id: 'users-total',
        title: t.usersPage.totalUsers,
        value: users.length,
        note: t.usersPage.noteTotal,
        tone: 'primary',
        icon: 'users',
      },
      {
        id: 'users-active',
        title: t.usersPage.activeAccounts,
        value: activeCount,
        note: t.usersPage.noteActive,
        tone: 'success',
        icon: 'available',
      },
      {
        id: 'users-inactive',
        title: t.usersPage.inactiveAccounts,
        value: inactiveCount,
        note:
          inactiveCount > 0
            ? t.usersPage.noteInactiveSome
            : t.usersPage.noteInactiveNone,
        tone: 'warning',
        icon: 'clock',
      },
    ];
  }, [users, isLoading, t.usersPage]);

  const filteredUsers = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return users.filter(
      (item) =>
        query === '' ||
        item.full_name.toLowerCase().includes(query) ||
        item.username.toLowerCase().includes(query)
    );
  }, [users, searchQuery]);

  const showSuccess = (text) => setFeedback({ type: 'success', text });
  const showError = (text) => setFeedback({ type: 'error', text });

  const handleToggleStatus = async (targetUser) => {
    setTogglingUserId(targetUser.id);
    setFeedback({ type: '', text: '' });

    try {
      const nextActive = targetUser.is_active ? 0 : 1;
      await onUpdateUser(targetUser.id, {
        full_name: targetUser.full_name,
        username: targetUser.username,
        role: targetUser.role,
        permissions: targetUser.permissions,
        is_active: nextActive,
      });
      showSuccess(
        nextActive === 1
          ? t.usersPage.toastActivated(targetUser.full_name)
          : t.usersPage.toastDeactivated(targetUser.full_name)
      );
    } catch (err) {
      showError(err.message || t.usersPage.toastToggleError);
    } finally {
      setTogglingUserId(null);
    }
  };

  const handleUserFormSubmit = async (payload) => {
    if (formState.user) {
      const res = await onUpdateUser(formState.user.id, payload);
      showSuccess(res?.message || t.usersPage.toastUpdated);
    } else {
      const res = await onCreateUser(payload);
      setSearchQuery('');
      showSuccess(res?.message || t.usersPage.toastCreated);
    }
  };

  const handlePasswordSubmit = async (userId, newPassword) => {
    const res = await onChangePassword(userId, newPassword);
    showSuccess(res?.message || t.usersPage.toastPasswordChanged);
  };

  const handleDeleteConfirm = async () => {
    const target = userToDelete;
    const res = await onDeleteUser(target.id);
    showSuccess(res?.message || t.usersPage.toastDeleted(target.full_name));
  };

  return (
    <div className="users-page">
      <StatsGrid stats={summaryStats} className="stats-grid--three" />

      {currentUser && (
        <section
          className="panel my-account-bar"
          aria-label={t.usersPage.myAccountAria}
        >
          <div className="my-account-bar__content">
            <div>
              <h2 className="panel__title">{t.usersPage.myAccountTitle}</h2>
              <p className="panel__subtitle">
                {currentUser.full_name} (
                <span dir="ltr">@{currentUser.username}</span>) —{' '}
                {t.usersPage.myAccountDesc}
              </p>
            </div>
            <button
              type="button"
              className="btn-icon-tool"
              onClick={onOpenMyAccount}
              data-tooltip={t.usersPage.myAccountBtn}
              aria-label={t.usersPage.myAccountBtn}
            >
              <Icon name="key" className="btn-icon-svg" />
            </button>
          </div>
        </section>
      )}

      {feedback.text && (
        <div
          className={`page-toast ${
            feedback.type === 'error'
              ? 'page-toast--error'
              : 'page-toast--success'
          }`}
          role={feedback.type === 'error' ? 'alert' : 'status'}
        >
          <div className="page-toast__body">
            <Icon
              name={
                feedback.type === 'error' ? 'alert-triangle' : 'check-circle'
              }
              className="btn-action__icon"
            />
            <span>{feedback.text}</span>
          </div>
          <button
            type="button"
            className="btn-icon-tool btn-icon-tool--sm"
            onClick={() => setFeedback({ type: '', text: '' })}
            data-tooltip={t.common.close}
            aria-label={t.common.close}
          >
            <Icon name="close" className="btn-icon-svg--sm" />
          </button>
        </div>
      )}

      <section className="panel" aria-labelledby="users-table-heading">
        <div className="panel__header">
          <div>
            <h2 id="users-table-heading" className="panel__title">
              {t.usersPage.heading}
            </h2>
            <p className="panel__subtitle">
              {isLoading
                ? t.usersPage.loadingSubtitle
                : error
                  ? t.usersPage.errorSubtitle
                  : t.usersPage.countSubtitle(filteredUsers.length, users.length)}
            </p>
          </div>

          <div className="panel__actions">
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
            <button
              type="button"
              className="btn-icon-primary"
              onClick={() => setFormState({ open: true, user: null })}
              disabled={isLoading || Boolean(error)}
              data-tooltip={t.usersPage.addUser}
              aria-label={t.usersPage.addUser}
            >
              <Icon name="user-plus" className="btn-icon-svg" />
            </button>
          </div>
        </div>

        <div className="panel__toolbar">
          <label
            className="table-search"
            aria-label={t.usersPage.searchAria}
          >
            <Icon name="search" className="table-search__icon" />
            <input
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder={t.usersPage.searchPlaceholder}
              className="table-search__input"
              disabled={isLoading || Boolean(error)}
            />
          </label>
        </div>

        {isLoading ? (
          <div className="panel-state" role="status" aria-live="polite">
            <span className="spinner" aria-hidden="true" />
            <p className="panel-state__title">{t.usersPage.loadingTitle}</p>
            <p className="panel-state__desc">{t.usersPage.loadingDesc}</p>
          </div>
        ) : error ? (
          <div className="panel-state panel-state--error" role="alert">
            <p className="panel-state__title">{t.usersPage.errorTitle}</p>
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
            <table className="data-table data-table--users">
              <thead>
                <tr>
                  <th scope="col">{t.usersPage.colUser}</th>
                  <th scope="col">{t.usersPage.colRole}</th>
                  <th scope="col">{t.usersPage.colPermissions}</th>
                  <th scope="col">{t.usersPage.colStatus}</th>
                  <th scope="col">{t.common.actions}</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.length > 0 ? (
                  filteredUsers.map((item) => {
                    const roleStyle = ROLE_BADGE_STYLES[item.role] || {
                      icon: 'user',
                      className: 'role-badge--viewer',
                    };
                    const roleLabel =
                      t.userRoleOptions[item.role] || item.role;
                    const enabledPermissions = PERMISSION_OPTIONS.filter(
                      (perm) =>
                        item.role === 'super_admin' ||
                        Boolean(item.permissions?.[perm.key])
                    );
                    const isSelf = currentUser?.id === item.id;
                    const isSuperAdmin = item.role === 'super_admin';
                    const isToggling = togglingUserId === item.id;

                    return (
                      <tr key={item.id}>
                        <td>
                          <div className="cell-stack">
                            <span className="data-table__book-title">
                              {item.full_name}{' '}
                              {isSelf && (
                                <span className="self-tag">
                                  {t.usersPage.selfTag}
                                </span>
                              )}
                            </span>
                            <span className="cell-stack__sub" dir="ltr">
                              @{item.username}
                            </span>
                          </div>
                        </td>
                        <td>
                          <span className={`role-badge ${roleStyle.className}`}>
                            <Icon
                              name={roleStyle.icon}
                              className="chip-icon"
                            />
                            <span>{roleLabel}</span>
                          </span>
                        </td>
                        <td>
                          <div className="perm-chips">
                            {enabledPermissions.length > 0 ? (
                              enabledPermissions.map((perm) => (
                                <span key={perm.key} className="perm-chip">
                                  {t.permissions[perm.key] || perm.label}
                                </span>
                              ))
                            ) : (
                              <span className="cell-stack__sub">
                                {t.usersPage.noPermissions}
                              </span>
                            )}
                          </div>
                        </td>
                        <td>
                          <div className="status-toggle-cell">
                            <span
                              className={`status-badge ${
                                item.is_active
                                  ? 'status-badge--available'
                                  : 'status-badge--overdue'
                              }`}
                            >
                              <span
                                className="status-badge__dot"
                                aria-hidden="true"
                              />
                              {item.is_active
                                ? t.usersPage.statusActive
                                : t.usersPage.statusInactive}
                            </span>
                            <button
                              type="button"
                              className="btn-quick-toggle btn-quick-toggle--icon"
                              onClick={() => handleToggleStatus(item)}
                              disabled={isToggling}
                              title={
                                item.is_active
                                  ? t.usersPage.toggleDeactivateTitle
                                  : t.usersPage.toggleActivateTitle
                              }
                              aria-label={
                                item.is_active
                                  ? t.usersPage.toggleDeactivateTitle
                                  : t.usersPage.toggleActivateTitle
                              }
                            >
                              {isToggling ? (
                                <span
                                  className="spinner spinner--xs"
                                  aria-hidden="true"
                                />
                              ) : (
                                <Icon
                                  name="power"
                                  className="btn-icon-svg--sm"
                                />
                              )}
                            </button>
                          </div>
                        </td>
                        <td>
                          <div className="table-actions">
                            <button
                              type="button"
                              className="btn-action btn-action--edit btn-action--icon-only"
                              onClick={() =>
                                setFormState({ open: true, user: item })
                              }
                              title={t.common.edit}
                              aria-label={`${t.common.edit} ${item.full_name}`}
                            >
                              <Icon name="edit" className="btn-action__icon" />
                            </button>
                            <button
                              type="button"
                              className="btn-action btn-action--password btn-action--icon-only"
                              onClick={() => setPasswordTarget(item)}
                              title={t.usersPage.passwordBtn}
                              aria-label={`${t.usersPage.passwordBtn} ${item.full_name}`}
                            >
                              <Icon name="key" className="btn-action__icon" />
                            </button>
                            <button
                              type="button"
                              className="btn-action btn-action--delete btn-action--icon-only"
                              onClick={() => setUserToDelete(item)}
                              disabled={isSelf || isSuperAdmin}
                              title={
                                isSelf
                                  ? t.usersPage.deleteSelfTitle
                                  : isSuperAdmin
                                    ? t.usersPage.deleteSuperTitle
                                    : t.usersPage.deleteUserTitle(
                                        item.full_name
                                      )
                              }
                              aria-label={
                                isSelf
                                  ? t.usersPage.deleteSelfTitle
                                  : isSuperAdmin
                                    ? t.usersPage.deleteSuperTitle
                                    : t.usersPage.deleteUserTitle(
                                        item.full_name
                                      )
                              }
                            >
                              <Icon name="trash" className="btn-action__icon" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={5} className="data-table__empty">
                      {users.length === 0 ? (
                        <p>{t.usersPage.emptyDb}</p>
                      ) : (
                        <>
                          <p>{t.usersPage.emptyMatch}</p>
                          <button
                            type="button"
                            className="btn-secondary btn-with-icon"
                            onClick={() => setSearchQuery('')}
                          >
                            <Icon name="reset" className="btn-action__icon" />
                            <span>{t.usersPage.resetSearch}</span>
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

      {formState.open && (
        <UserFormModal
          key={formState.user ? `edit-user-${formState.user.id}` : 'new-user'}
          user={formState.user}
          onClose={() => setFormState({ open: false, user: null })}
          onSubmit={handleUserFormSubmit}
        />
      )}

      {passwordTarget && (
        <ChangePasswordModal
          key={`pw-user-${passwordTarget.id}`}
          user={passwordTarget}
          onClose={() => setPasswordTarget(null)}
          onSubmit={handlePasswordSubmit}
        />
      )}

      {userToDelete && (
        <ConfirmModal
          key={`delete-user-${userToDelete.id}`}
          title={t.usersPage.deleteModalTitle}
          subtitle={t.usersPage.deleteModalSubtitle}
          message={
            <>
              {t.usersPage.deleteModalPrefix}{' '}
              <strong>«{userToDelete.full_name}»</strong> (@
              {userToDelete.username}){t.common.questionMark}
            </>
          }
          loadingLabel={t.common.deleting}
          onClose={() => setUserToDelete(null)}
          onConfirm={handleDeleteConfirm}
        />
      )}
    </div>
  );
}
