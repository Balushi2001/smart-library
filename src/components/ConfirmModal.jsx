import { useEffect, useState } from 'react';
import { useLanguage } from '../hooks/useLanguage';
import { Icon } from './Icons';

export function ConfirmModal({
  title,
  subtitle,
  message,
  confirmLabel,
  loadingLabel,
  onClose,
  onConfirm,
}) {
  const { t } = useLanguage();
  const [isPending, setIsPending] = useState(false);
  const [actionError, setActionError] = useState('');

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !isPending) {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isPending, onClose]);

  const handleConfirm = async () => {
    setIsPending(true);
    setActionError('');
    try {
      await onConfirm();
      onClose();
    } catch (err) {
      setActionError(err.message || t.common.actionErrorFallback);
    } finally {
      setIsPending(false);
    }
  };

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onClick={() => {
        if (!isPending) {
          onClose();
        }
      }}
    >
      <div
        className="modal modal--compact"
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-modal-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="modal__header">
          <div>
            <h3 id="confirm-modal-title" className="modal__title">
              {title}
            </h3>
            {subtitle && <p className="modal__subtitle">{subtitle}</p>}
          </div>
          <button
            type="button"
            className="modal__close-btn"
            onClick={onClose}
            disabled={isPending}
            aria-label={t.common.closeModalAria}
          >
            <Icon name="close" />
          </button>
        </div>

        <div className="modal__body">
          {actionError && (
            <div className="form-alert" role="alert">
              {actionError}
            </div>
          )}

          <p className="confirm-message">{message}</p>

          <div className="modal__footer">
            <button
              type="button"
              className="btn-secondary"
              onClick={onClose}
              disabled={isPending}
            >
              {t.common.cancel}
            </button>
            <button
              type="button"
              className="btn-danger"
              onClick={handleConfirm}
              disabled={isPending}
            >
              {isPending
                ? loadingLabel || t.common.processing
                : confirmLabel || t.common.confirmDelete}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
