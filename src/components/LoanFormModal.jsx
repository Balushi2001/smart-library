import { useEffect, useState } from 'react';
import { useLanguage } from '../hooks/useLanguage';
import { validateLoanForm } from '../utils/formValidation';
import { FieldError } from './FieldError';
import { Icon } from './Icons';

function getTodayIso() {
  return new Date().toISOString().slice(0, 10);
}

function addDaysIso(baseIso, days) {
  const date = new Date(`${baseIso}T00:00:00`);
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
}

export function LoanFormModal({
  availableBooks,
  members,
  defaultLoanDays = 14,
  onClose,
  onSubmit,
}) {
  const { language, t } = useLanguage();
  const isEn = language === 'en';
  const activeMembers = members.filter((member) => member.status !== 'موقوف');
  const today = getTodayIso();

  const [bookId, setBookId] = useState(() =>
    availableBooks[0] ? String(availableBooks[0].id) : ''
  );
  const [memberId, setMemberId] = useState(() =>
    activeMembers[0] ? String(activeMembers[0].id) : ''
  );
  const [loanDate, setLoanDate] = useState(today);
  const [dueDate, setDueDate] = useState(() =>
    addDaysIso(today, defaultLoanDays)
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

  const validateFields = (nextState, keys) => {
    const errors = validateLoanForm(nextState, isEn);
    setFieldErrors((prev) => {
      const updated = { ...prev };
      keys.forEach((key) => {
        updated[key] = errors[key] || '';
      });
      return updated;
    });
  };

  const handleLoanDateChange = (event) => {
    const nextLoanDate = event.target.value;
    setLoanDate(nextLoanDate);
    validateFields(
      { bookId, memberId, loanDate: nextLoanDate, dueDate },
      ['loanDate', 'dueDate']
    );
    if (formError) setFormError('');
  };

  const applyDurationPreset = (days) => {
    const nextDueDate = addDaysIso(loanDate || today, days);
    setDueDate(nextDueDate);
    validateFields(
      { bookId, memberId, loanDate, dueDate: nextDueDate },
      ['dueDate']
    );
    if (formError) setFormError('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    const validationErrors = validateLoanForm(
      { bookId, memberId, loanDate, dueDate },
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
      await onSubmit({
        bookId: Number(bookId),
        memberId: Number(memberId),
        loanDate,
        dueDate,
      });
      onClose();
    } catch (err) {
      if (err.fieldErrors) {
        setFieldErrors(err.fieldErrors);
      }
      setFormError(err.message || t.loans.createError);
    } finally {
      setIsSubmitting(false);
    }
  };

  const canSubmit = availableBooks.length > 0 && activeMembers.length > 0;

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
        aria-labelledby="loan-form-modal-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="modal__header">
          <div>
            <h3 id="loan-form-modal-title" className="modal__title">
              {t.loans.modalTitle}
            </h3>
            <p className="modal__subtitle">{t.loans.modalSubtitle}</p>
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

          {availableBooks.length === 0 && (
            <div className="form-alert" role="status">
              {t.loans.noAvailableBooksWarning}
            </div>
          )}

          <div className="form-field">
            <label htmlFor="loan-book-select" className="form-field__label">
              {t.loans.availableBookLabel}
            </label>
            <select
              id="loan-book-select"
              value={bookId}
              onChange={(event) => {
                const nextBookId = event.target.value;
                setBookId(nextBookId);
                validateFields(
                  { bookId: nextBookId, memberId, loanDate, dueDate },
                  ['bookId']
                );
                if (formError) setFormError('');
              }}
              className={`form-field__control ${fieldErrors.bookId ? 'form-field__control--error' : ''}`}
              disabled={isSubmitting || availableBooks.length === 0}
              required
            >
              {availableBooks.length === 0 ? (
                <option value="">{t.loans.noAvailableBooksOption}</option>
              ) : (
                availableBooks.map((book) => (
                  <option key={book.id} value={book.id}>
                    {book.title} — {book.author}
                  </option>
                ))
              )}
            </select>
            <FieldError error={fieldErrors.bookId} />
          </div>

          <div className="form-field">
            <label htmlFor="loan-member-select" className="form-field__label">
              {t.loans.borrowerLabel}
            </label>
            <select
              id="loan-member-select"
              value={memberId}
              onChange={(event) => {
                const nextMemberId = event.target.value;
                setMemberId(nextMemberId);
                validateFields(
                  { bookId, memberId: nextMemberId, loanDate, dueDate },
                  ['memberId']
                );
                if (formError) setFormError('');
              }}
              className={`form-field__control ${fieldErrors.memberId ? 'form-field__control--error' : ''}`}
              disabled={isSubmitting || activeMembers.length === 0}
              required
            >
              {activeMembers.length === 0 ? (
                <option value="">{t.loans.noActiveMembersOption}</option>
              ) : (
                activeMembers.map((member) => (
                  <option key={member.id} value={member.id}>
                    {member.name} (
                    {t.membershipType[member.membershipType] ||
                      member.membershipType}
                    )
                  </option>
                ))
              )}
            </select>
            <FieldError error={fieldErrors.memberId} />
          </div>

          <div className="form-row">
            <div className="form-field">
              <label htmlFor="loan-date-input" className="form-field__label">
                {t.loans.loanDateLabel}
              </label>
              <input
                id="loan-date-input"
                type="date"
                value={loanDate}
                onChange={handleLoanDateChange}
                className={`form-field__control ${fieldErrors.loanDate ? 'form-field__control--error' : ''}`}
                disabled={isSubmitting}
                required
              />
              <FieldError error={fieldErrors.loanDate} />
            </div>

            <div className="form-field">
              <label htmlFor="loan-due-date-input" className="form-field__label">
                {t.loans.dueDateLabel}
              </label>
              <input
                id="loan-due-date-input"
                type="date"
                value={dueDate}
                onChange={(event) => {
                  const nextDueDate = event.target.value;
                  setDueDate(nextDueDate);
                  validateFields(
                    { bookId, memberId, loanDate, dueDate: nextDueDate },
                    ['dueDate']
                  );
                  if (formError) setFormError('');
                }}
                className={`form-field__control ${fieldErrors.dueDate ? 'form-field__control--error' : ''}`}
                disabled={isSubmitting}
                required
              />
              <FieldError error={fieldErrors.dueDate} />
            </div>
          </div>

          <div
            className="duration-presets"
            aria-label={t.loans.quickDurationAria}
          >
            <span className="duration-presets__label">
              {t.loans.quickDurationLabel}
            </span>
            {[7, 14, 30].map((days) => (
              <button
                key={days}
                type="button"
                className="duration-preset-btn"
                onClick={() => applyDurationPreset(days)}
                disabled={isSubmitting}
              >
                {t.loans.daysLabel(days)}
              </button>
            ))}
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
              disabled={isSubmitting || !canSubmit}
            >
              {isSubmitting ? t.loans.submittingLoan : t.loans.submitLoan}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
