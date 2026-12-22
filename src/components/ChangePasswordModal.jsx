import { useEffect, useState } from 'react';
import { useLanguage } from '../hooks/useLanguage';
import { validateChangePasswordForm } from '../utils/formValidation';
import { FieldError } from './FieldError';
import { Icon } from './Icons';

export function ChangePasswordModal({ user, onClose, onSubmit }) {
  const { language, t } = useLanguage();
  const isEn = language === 'en';
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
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

  const validateFields = (nextNew, nextConfirm, keys) => {
    const errors = validateChangePasswordForm(
      { newPassword: nextNew, confirmPassword: nextConfirm },
      isEn
    );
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

    const validationErrors = validateChangePasswordForm(
      { newPassword, confirmPassword },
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
      await onSubmit(user.id, newPassword);
      onClose();
    } catch (err) {
      if (err.fieldErrors) {
        setFieldErrors(err.fieldErrors);
      }
      setFormError(err.message || t.passwordModal.errorFallback);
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
        className="modal modal--compact"
        role="dialog"
        aria-modal="true"
        aria-labelledby="change-password-modal-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="modal__header">
          <div>
            <h3 id="change-password-modal-title" className="modal__title">
              {t.passwordModal.title}
            </h3>
            <p className="modal__subtitle">
              {t.passwordModal.subtitlePrefix}{' '}
              <strong>{user.full_name}</strong> (@{user.username})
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

          <div className="form-field">
            <label htmlFor="new-password-input" className="form-field__label">
              {t.passwordModal.newPasswordLabel}
            </label>
            <div className="password-field">
              <input
                id="new-password-input"
                type={showNew ? 'text' : 'password'}
                value={newPassword}
                onChange={(e) => {
                  const next = e.target.value;
                  setNewPassword(next);
                  validateFields(
                    next,
                    confirmPassword,
                    confirmPassword ? ['newPassword', 'confirmPassword'] : ['newPassword']
                  );
                  if (formError) setFormError('');
                }}
                placeholder={t.userModal.passwordPlaceholder}
                className={`form-field__control password-field__input ${fieldErrors.newPassword ? 'form-field__control--error' : ''}`}
                dir="ltr"
                disabled={isSubmitting}
                autoFocus
                required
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
            <label
              htmlFor="confirm-password-input"
              className="form-field__label"
            >
              {t.passwordModal.confirmPasswordLabel}
            </label>
            <div className="password-field">
              <input
                id="confirm-password-input"
                type={showConfirm ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => {
                  const next = e.target.value;
                  setConfirmPassword(next);
                  validateFields(newPassword, next, ['confirmPassword']);
                  if (formError) setFormError('');
                }}
                placeholder={t.passwordModal.confirmPlaceholder}
                className={`form-field__control password-field__input ${fieldErrors.confirmPassword ? 'form-field__control--error' : ''}`}
                dir="ltr"
                disabled={isSubmitting}
                required
              />
              <button
                type="button"
                className="password-field__toggle"
                onClick={() => setShowConfirm((prev) => !prev)}
                disabled={isSubmitting}
                aria-label={
                  showConfirm
                    ? t.passwordModal.hideConfirm
                    : t.passwordModal.showConfirm
                }
              >
                <Icon name={showConfirm ? 'eye-off' : 'eye'} />
              </button>
            </div>
            <FieldError error={fieldErrors.confirmPassword} />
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
              {isSubmitting ? t.passwordModal.updating : t.passwordModal.submit}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
