import { useEffect, useState } from 'react';
import { useLanguage } from '../hooks/useLanguage';
import { validateMemberForm } from '../utils/formValidation';
import { FieldError } from './FieldError';
import { Icon } from './Icons';

export function MemberFormModal({ member = null, onClose, onSubmit }) {
  const { language, t } = useLanguage();
  const isEn = language === 'en';
  const isEditMode = Boolean(member);
  const [formData, setFormData] = useState(() => ({
    name: member?.name || '',
    email: member?.email || '',
    phone: member?.phone || '',
    membershipType: member?.membershipType || 'عضو قياسي',
    status: member?.status || 'نشط',
  }));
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

  const validateSingle = (field, nextState) => {
    const errors = validateMemberForm(nextState, isEn);
    setFieldErrors((prev) => ({
      ...prev,
      [field]: errors[field] || '',
    }));
  };

  const handleChange = (field) => (event) => {
    const nextState = {
      ...formData,
      [field]: event.target.value,
    };
    setFormData(nextState);
    validateSingle(field, nextState);
    if (formError) {
      setFormError('');
    }
  };

  const handleBlur = (field) => () => {
    validateSingle(field, formData);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    const payload = {
      name: formData.name.trim(),
      email: formData.email.trim(),
      phone: formData.phone.trim(),
      membershipType: formData.membershipType,
      status: formData.status,
    };

    const validationErrors = validateMemberForm(payload, isEn);
    if (Object.keys(validationErrors).length > 0) {
      setFieldErrors(validationErrors);
      setFormError(isEn ? 'Please fix the highlighted fields' : 'يرجى تصحيح الأخطاء');
      return;
    }

    setIsSubmitting(true);
    setFormError('');
    setFieldErrors({});

    try {
      await onSubmit(payload);
      onClose();
    } catch (err) {
      if (err.fieldErrors) {
        setFieldErrors(err.fieldErrors);
      }
      setFormError(err.message || t.borrowers.saveError);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onClick={() => {
        if (!isSubmitting) {
          onClose();
        }
      }}
    >
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="member-form-modal-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="modal__header">
          <div>
            <h3 id="member-form-modal-title" className="modal__title">
              {isEditMode ? t.borrowers.formEditTitle : t.borrowers.formAddTitle}
            </h3>
            <p className="modal__subtitle">
              {isEditMode
                ? t.borrowers.formEditSubtitle
                : t.borrowers.formAddSubtitle}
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
            <label htmlFor="member-name-input" className="form-field__label">
              {t.borrowers.nameLabel}
            </label>
            <input
              id="member-name-input"
              type="text"
              value={formData.name}
              onChange={handleChange('name')}
              onBlur={handleBlur('name')}
              placeholder={t.borrowers.namePlaceholder}
              className={`form-field__control ${fieldErrors.name ? 'form-field__control--error' : ''}`}
              disabled={isSubmitting}
              autoFocus
              required
            />
            <FieldError error={fieldErrors.name} />
          </div>

          <div className="form-row">
            <div className="form-field">
              <label htmlFor="member-email-input" className="form-field__label">
                {t.borrowers.emailLabel}
              </label>
              <input
                id="member-email-input"
                type="email"
                value={formData.email}
                onChange={handleChange('email')}
                onBlur={handleBlur('email')}
                placeholder="name@example.com"
                className={`form-field__control ${fieldErrors.email ? 'form-field__control--error' : ''}`}
                dir="ltr"
                disabled={isSubmitting}
                required
              />
              <FieldError error={fieldErrors.email} />
            </div>

            <div className="form-field">
              <label htmlFor="member-phone-input" className="form-field__label">
                {t.borrowers.phoneLabel}
              </label>
              <input
                id="member-phone-input"
                type="tel"
                value={formData.phone}
                onChange={handleChange('phone')}
                onBlur={handleBlur('phone')}
                placeholder="05XXXXXXXX"
                className={`form-field__control ${fieldErrors.phone ? 'form-field__control--error' : ''}`}
                dir="ltr"
                disabled={isSubmitting}
              />
              <FieldError error={fieldErrors.phone} />
            </div>
          </div>

          <div className="form-row">
            <div className="form-field">
              <label
                htmlFor="member-membership-select"
                className="form-field__label"
              >
                {t.borrowers.membershipLabel}
              </label>
              <select
                id="member-membership-select"
                value={formData.membershipType}
                onChange={handleChange('membershipType')}
                className={`form-field__control ${fieldErrors.membershipType ? 'form-field__control--error' : ''}`}
                disabled={isSubmitting}
              >
                <option value="عضو قياسي">
                  {t.membershipType['عضو قياسي']}
                </option>
                <option value="عضو باحث">
                  {t.membershipType['عضو باحث']}
                </option>
                <option value="عضو مميز">
                  {t.membershipType['عضو مميز']}
                </option>
              </select>
              <FieldError error={fieldErrors.membershipType} />
            </div>

            <div className="form-field">
              <label
                htmlFor="member-status-select"
                className="form-field__label"
              >
                {t.borrowers.statusLabel}
              </label>
              <select
                id="member-status-select"
                value={formData.status}
                onChange={handleChange('status')}
                className={`form-field__control ${fieldErrors.status ? 'form-field__control--error' : ''}`}
                disabled={isSubmitting}
              >
                <option value="نشط">{t.memberStatus['نشط']}</option>
                <option value="متأخر">{t.memberStatus['متأخر']}</option>
                <option value="موقوف">{t.memberStatus['موقوف']}</option>
              </select>
              <FieldError error={fieldErrors.status} />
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
                  ? t.borrowers.submitEdit
                  : t.borrowers.submitAdd}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
