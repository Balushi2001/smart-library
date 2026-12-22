import { useEffect, useState } from 'react';
import { useLanguage } from '../hooks/useLanguage';
import { validateUserForm } from '../utils/formValidation';
import { FieldError } from './FieldError';
import { Icon } from './Icons';
import {
  PERMISSION_OPTIONS,
  ROLE_DEFAULT_PERMISSIONS,
  USER_ROLE_OPTIONS,
} from '../utils/userRoles';

export function UserFormModal({ user = null, onClose, onSubmit }) {
  const { language, t } = useLanguage();
  const isEn = language === 'en';
  const isEditMode = Boolean(user);
  const [fullName, setFullName] = useState(() => user?.full_name || '');
  const [username, setUsername] = useState(() => user?.username || '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState(() => user?.role || 'staff');
  const [isActive, setIsActive] = useState(() =>
    user ? Boolean(user.is_active) : true
  );
  const [permissions, setPermissions] = useState(() =>
    user?.permissions
      ? { ...ROLE_DEFAULT_PERMISSIONS.viewer, ...user.permissions }
      : { ...ROLE_DEFAULT_PERMISSIONS.staff }
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !isSubmitting) {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isSubmitting, onClose]);

  const validateField = (field, nextValues) => {
    const errors = validateUserForm(nextValues, { isEdit: isEditMode, isEn });
    setFieldErrors((prev) => ({
      ...prev,
      [field]: errors[field] || '',
    }));
  };

  const handleRoleChange = (nextRole) => {
    setRole(nextRole);
    if (ROLE_DEFAULT_PERMISSIONS[nextRole]) {
      setPermissions({ ...ROLE_DEFAULT_PERMISSIONS[nextRole] });
    }
    validateField('role', {
      full_name: fullName,
      username,
      password,
      role: nextRole,
    });
    if (formError) setFormError('');
  };

  const applyRolePreset = () => {
    if (ROLE_DEFAULT_PERMISSIONS[role]) {
      setPermissions({ ...ROLE_DEFAULT_PERMISSIONS[role] });
    }
  };

  const togglePermission = (key) => {
    setPermissions((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    const cleanFullName = fullName.trim();
    const cleanUsername = username.trim();

    const validationErrors = validateUserForm(
      {
        full_name: cleanFullName,
        username: cleanUsername,
        password,
        role,
      },
      { isEdit: isEditMode, isEn }
    );
    if (Object.keys(validationErrors).length > 0) {
      setFieldErrors(validationErrors);
      setFormError(isEn ? 'Please fix the highlighted fields' : 'يرجى تصحيح الأخطاء');
      return;
    }

    setIsSubmitting(true);
    setFormError('');
    setFieldErrors({});

    try {
      const payload = {
        full_name: cleanFullName,
        username: cleanUsername,
        role,
        permissions,
        is_active: isActive ? 1 : 0,
      };

      if (!isEditMode) {
        payload.password = password;
      }

      await onSubmit(payload);
      onClose();
    } catch (err) {
      if (err.fieldErrors) {
        setFieldErrors(err.fieldErrors);
      }
      setFormError(err.message || t.userModal.saveError);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onClick={() => {
        if (!isSubmitting) onClose();
      }}
    >
      <div
        className="modal modal--wide"
        role="dialog"
        aria-modal="true"
        aria-labelledby="user-form-modal-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="modal__header">
          <div>
            <h3 id="user-form-modal-title" className="modal__title">
              {isEditMode ? t.userModal.editTitle : t.userModal.addTitle}
            </h3>
            <p className="modal__subtitle">
              {isEditMode
                ? t.userModal.editSubtitle(user.username)
                : t.userModal.addSubtitle}
            </p>
          </div>
          <button
            type="button"
            className="modal__close-btn"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label={t.common.closeModalAria}
          >
            <Icon name="close" />
          </button>
        </div>

        <form className="modal__form" onSubmit={handleSubmit} noValidate>
          {formError && (
            <div className="form-alert" role="alert">
              {formError}
            </div>
          )}

          <div className="form-row">
            <div className="form-field">
              <label htmlFor="user-fullname-input" className="form-field__label">
                {t.userModal.fullNameLabel}
              </label>
              <input
                id="user-fullname-input"
                type="text"
                value={fullName}
                onChange={(e) => {
                  const next = e.target.value;
                  setFullName(next);
                  validateField('full_name', {
                    full_name: next,
                    username,
                    password,
                    role,
                  });
                  if (formError) setFormError('');
                }}
                onBlur={() =>
                  validateField('full_name', {
                    full_name: fullName,
                    username,
                    password,
                    role,
                  })
                }
                placeholder={t.userModal.fullNamePlaceholder}
                className={`form-field__control ${fieldErrors.full_name ? 'form-field__control--error' : ''}`}
                disabled={isSubmitting}
                autoFocus
                required
              />
              <FieldError error={fieldErrors.full_name} />
            </div>

            <div className="form-field">
              <label htmlFor="user-username-input" className="form-field__label">
                {t.userModal.usernameLabel}
              </label>
              <input
                id="user-username-input"
                type="text"
                value={username}
                onChange={(e) => {
                  const next = e.target.value;
                  setUsername(next);
                  validateField('username', {
                    full_name: fullName,
                    username: next,
                    password,
                    role,
                  });
                  if (formError) setFormError('');
                }}
                onBlur={() =>
                  validateField('username', {
                    full_name: fullName,
                    username,
                    password,
                    role,
                  })
                }
                placeholder={t.userModal.usernamePlaceholder}
                className={`form-field__control ${fieldErrors.username ? 'form-field__control--error' : ''}`}
                dir="ltr"
                disabled={isSubmitting}
                required
              />
              <FieldError error={fieldErrors.username} />
            </div>
          </div>

          {!isEditMode && (
            <div className="form-field">
              <label
                htmlFor="user-password-input"
                className="form-field__label"
              >
                {t.userModal.passwordLabel}
              </label>
              <div className="password-field">
                <input
                  id="user-password-input"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => {
                    const next = e.target.value;
                    setPassword(next);
                    validateField('password', {
                      full_name: fullName,
                      username,
                      password: next,
                      role,
                    });
                    if (formError) setFormError('');
                  }}
                  onBlur={() =>
                    validateField('password', {
                      full_name: fullName,
                      username,
                      password,
                      role,
                    })
                  }
                  placeholder={t.userModal.passwordPlaceholder}
                  className={`form-field__control password-field__input ${fieldErrors.password ? 'form-field__control--error' : ''}`}
                  dir="ltr"
                  disabled={isSubmitting}
                  required
                />
                <button
                  type="button"
                  className="password-field__toggle"
                  onClick={() => setShowPassword((prev) => !prev)}
                  disabled={isSubmitting}
                  aria-label={
                    showPassword ? t.login.hidePassword : t.login.showPassword
                  }
                >
                  <Icon name={showPassword ? 'eye-off' : 'eye'} />
                </button>
              </div>
              <FieldError error={fieldErrors.password} />
            </div>
          )}

          <div className="form-row">
            <div className="form-field">
              <label htmlFor="user-role-select" className="form-field__label">
                {t.userModal.roleLabel}
              </label>
              <select
                id="user-role-select"
                value={role}
                onChange={(e) => handleRoleChange(e.target.value)}
                className="form-field__control"
                disabled={isSubmitting}
              >
                {USER_ROLE_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {t.userRoleOptions[option.value] || option.label} (
                    {option.value})
                  </option>
                ))}
              </select>
            </div>

            <div className="form-field">
              <label htmlFor="user-status-select" className="form-field__label">
                {t.userModal.statusLabel}
              </label>
              <select
                id="user-status-select"
                value={isActive ? '1' : '0'}
                onChange={(e) => setIsActive(e.target.value === '1')}
                className="form-field__control"
                disabled={isSubmitting}
              >
                <option value="1">{t.usersPage.statusActive}</option>
                <option value="0">{t.usersPage.statusInactive}</option>
              </select>
            </div>
          </div>

          <div className="permissions-box">
            <div className="permissions-box__header">
              <span className="form-field__label">
                {t.userModal.permissionsTitle}
              </span>
              <button
                type="button"
                className="duration-preset-btn"
                onClick={applyRolePreset}
                disabled={isSubmitting}
              >
                {t.userModal.applyRolePreset}
              </button>
            </div>

            <div className="permissions-grid">
              {PERMISSION_OPTIONS.map((perm) => (
                <label key={perm.key} className="permission-check">
                  <input
                    type="checkbox"
                    checked={Boolean(permissions[perm.key])}
                    onChange={() => togglePermission(perm.key)}
                    disabled={isSubmitting}
                  />
                  <span>{t.permissions[perm.key] || perm.label}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="modal__footer">
            <button
              type="button"
              className="btn-secondary"
              onClick={onClose}
              disabled={isSubmitting}
            >
              {t.common.cancel}
            </button>
            <button
              type="submit"
              className="btn-primary"
              disabled={isSubmitting}
            >
              {isSubmitting
                ? t.common.saving
                : isEditMode
                  ? t.userModal.submitEdit
                  : t.userModal.submitAdd}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
