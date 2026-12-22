import { useEffect, useState } from 'react';
import { useLanguage } from '../hooks/useLanguage';
import { validateProfileForm } from '../utils/formValidation';
import { FieldError } from './FieldError';
import { Icon } from './Icons';

export function AccountProfileModal({ user, onClose, onSave }) {
  const { language, t } = useLanguage();
  const isEn = language === 'en';
  const [fullName, setFullName] = useState(() => user?.full_name || '');
  const [username, setUsername] = useState(() => user?.username || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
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

  const validateFields = (nextValues, keys) => {
    const errors = validateProfileForm(nextValues, isEn);
    setFieldErrors((prev) => {
      const updated = { ...prev };
      keys.forEach((key) => {
        updated[key] = errors[key] || '';
      });
      return updated;
    });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    const cleanFullName = fullName.trim();
    const cleanUsername = username.trim();

    const validationErrors = validateProfileForm(
      {
        full_name: cleanFullName,
        username: cleanUsername,
        currentPassword,
        newPassword,
        confirmNewPassword,
      },
      isEn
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
      await onSave({
        full_name: cleanFullName,
        username: cleanUsername,
        ...(newPassword ? { currentPassword, newPassword } : {}),
      });
      onClose();
    } catch (err) {
      if (err.fieldErrors) {
        setFieldErrors(err.fieldErrors);
      }
      setFormError(err.message || t.accountModal.saveError);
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
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="account-profile-modal-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="modal__header">
          <div>
            <h3 id="account-profile-modal-title" className="modal__title">
              {t.accountModal.title}
            </h3>
            <p className="modal__subtitle">{t.accountModal.subtitle}</p>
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
              <label htmlFor="profile-fullname" className="form-field__label">
                {t.userModal.fullNameLabel}
              </label>
              <input
                id="profile-fullname"
                type="text"
                value={fullName}
                onChange={(e) => {
                  const next = e.target.value;
                  setFullName(next);
                  validateFields(
                    {
                      full_name: next,
                      username,
                      currentPassword,
                      newPassword,
                      confirmNewPassword,
                    },
                    ['full_name']
                  );
                  if (formError) setFormError('');
                }}
                className={`form-field__control ${fieldErrors.full_name ? 'form-field__control--error' : ''}`}
                disabled={isSubmitting}
                required
              />
              <FieldError error={fieldErrors.full_name} />
            </div>

            <div className="form-field">
              <label htmlFor="profile-username" className="form-field__label">
                {t.userModal.usernameLabel}
              </label>
              <input
                id="profile-username"
                type="text"
                value={username}
                onChange={(e) => {
                  const next = e.target.value;
                  setUsername(next);
                  validateFields(
                    {
                      full_name: fullName,
                      username: next,
                      currentPassword,
                      newPassword,
                      confirmNewPassword,
                    },
                    ['username']
                  );
                  if (formError) setFormError('');
                }}
                className={`form-field__control ${fieldErrors.username ? 'form-field__control--error' : ''}`}
                dir="ltr"
                disabled={isSubmitting}
                required
              />
              <FieldError error={fieldErrors.username} />
            </div>
          </div>

          <div className="profile-divider">
            <span>{t.accountModal.divider}</span>
          </div>

          <div className="form-field">
            <label htmlFor="profile-current-pw" className="form-field__label">
              {t.accountModal.currentPasswordLabel}
            </label>
            <div className="password-field">
              <input
                id="profile-current-pw"
                type={showCurrent ? 'text' : 'password'}
                value={currentPassword}
                onChange={(e) => {
                  const next = e.target.value;
                  setCurrentPassword(next);
                  validateFields(
                    {
                      full_name: fullName,
                      username,
                      currentPassword: next,
                      newPassword,
                      confirmNewPassword,
                    },
                    ['currentPassword']
                  );
                  if (formError) setFormError('');
                }}
                placeholder={t.accountModal.currentPasswordPlaceholder}
                className={`form-field__control password-field__input ${fieldErrors.currentPassword ? 'form-field__control--error' : ''}`}
                dir="ltr"
                disabled={isSubmitting}
              />
              <button
                type="button"
                className="password-field__toggle"
                onClick={() => setShowCurrent((prev) => !prev)}
                disabled={isSubmitting}
                aria-label={
                  showCurrent
                    ? t.accountModal.hideCurrent
                    : t.accountModal.showCurrent
                }
              >
                <Icon name={showCurrent ? 'eye-off' : 'eye'} />
              </button>
            </div>
            <FieldError error={fieldErrors.currentPassword} />
          </div>

          <div className="form-row">
            <div className="form-field">
              <label htmlFor="profile-new-pw" className="form-field__label">
                {t.passwordModal.newPasswordLabel}
              </label>
              <div className="password-field">
                <input
                  id="profile-new-pw"
                  type={showNew ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(e) => {
                    const next = e.target.value;
                    setNewPassword(next);
                    validateFields(
                      {
                        full_name: fullName,
                        username,
                        currentPassword,
                        newPassword: next,
                        confirmNewPassword,
                      },
                      ['currentPassword', 'newPassword', 'confirmNewPassword']
                    );
                    if (formError) setFormError('');
                  }}
                  placeholder={t.userModal.passwordPlaceholder}
                  className={`form-field__control password-field__input ${fieldErrors.newPassword ? 'form-field__control--error' : ''}`}
                  dir="ltr"
                  disabled={isSubmitting}
                />
                <button
                  type="button"
                  className="password-field__toggle"
                  onClick={() => setShowNew((prev) => !prev)}
                  disabled={isSubmitting}
                  aria-label={
                    showNew ? t.login.hidePassword : t.login.showPassword
                  }
                >
                  <Icon name={showNew ? 'eye-off' : 'eye'} />
                </button>
              </div>
              <FieldError error={fieldErrors.newPassword} />
            </div>

            <div className="form-field">
              <label htmlFor="profile-confirm-pw" className="form-field__label">
                {t.passwordModal.confirmPasswordLabel}
              </label>
              <input
                id="profile-confirm-pw"
                type={showNew ? 'text' : 'password'}
                value={confirmNewPassword}
                onChange={(e) => {
                  const next = e.target.value;
                  setConfirmNewPassword(next);
                  validateFields(
                    {
                      full_name: fullName,
                      username,
                      currentPassword,
                      newPassword,
                      confirmNewPassword: next,
                    },
                    ['confirmNewPassword']
                  );
                  if (formError) setFormError('');
                }}
                placeholder={t.passwordModal.confirmPlaceholder}
                className={`form-field__control ${fieldErrors.confirmNewPassword ? 'form-field__control--error' : ''}`}
                dir="ltr"
                disabled={isSubmitting}
              />
              <FieldError error={fieldErrors.confirmNewPassword} />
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
              {isSubmitting ? t.common.saving : t.accountModal.submit}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
