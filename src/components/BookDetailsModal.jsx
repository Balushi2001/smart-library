import { useEffect } from 'react';
import { useLanguage } from '../hooks/useLanguage';
import {
  DEFAULT_BOOK_COVER,
  getAttachmentFileName,
  getBookAttachmentUrl,
  getBookCoverUrl,
  isPdfAttachment,
} from '../utils/bookCovers';
import { Icon } from './Icons';

export function BookDetailsModal({
  book,
  canEdit,
  onClose,
  onEdit,
  onToggleStatus,
}) {
  const { t } = useLanguage();

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  if (!book) {
    return null;
  }

  const isAvailable = book.status === 'متاح';
  const attachmentUrl = getBookAttachmentUrl(book);
  const isPdf = isPdfAttachment(book.filePath);
  const attachmentName = getAttachmentFileName(book.filePath);

  return (
    <div className="modal-backdrop" role="presentation" onClick={onClose}>
      <div
        className="modal modal--wide"
        role="dialog"
        aria-modal="true"
        aria-labelledby="book-details-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="modal__header">
          <div>
            <h3 id="book-details-title" className="modal__title">
              {t.books.detailsTitle}
            </h3>
            <p className="modal__subtitle">{t.books.detailsSubtitle}</p>
          </div>
          <button
            type="button"
            className="modal__close-btn"
            onClick={onClose}
            aria-label={t.common.closeModalAria}
          >
            <Icon name="close" />
          </button>
        </div>

        <div className="book-details">
          <div className="book-details__cover-wrap">
            <img
              src={getBookCoverUrl(book)}
              alt={t.books.coverAlt(book.title)}
              className="book-details__cover"
              onError={(event) => {
                event.currentTarget.src = DEFAULT_BOOK_COVER;
              }}
            />
          </div>

          <div className="book-details__info">
            <span className="category-chip">
              <Icon name="bookmark" className="chip-icon" />
              <span>{book.category}</span>
            </span>

            <h4 className="book-details__title">{book.title}</h4>
            <p className="book-details__author">
              {t.books.detailsAuthorPrefix} {book.author}
            </p>

            <div className="book-details__status-row">
              <span
                className={`status-badge ${
                  isAvailable
                    ? 'status-badge--available'
                    : 'status-badge--borrowed'
                }`}
              >
                <span className="status-badge__dot" aria-hidden="true" />
                {t.bookStatus[book.status] || book.status}
              </span>
              <span className="book-details__id">
                {t.books.detailsRecordId(book.id)}
              </span>
            </div>

            {attachmentUrl && (
              <a
                href={attachmentUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="book-details__attachment"
              >
                <Icon
                  name={isPdf ? 'file-pdf' : 'paperclip'}
                  className="chip-icon"
                />
                <span dir="ltr" className="book-details__attachment-name">
                  {attachmentName}
                </span>
                <Icon name="external-link" className="chip-icon" />
              </a>
            )}

            <div className="book-details__actions">
              {canEdit && (
                <>
                  <button
                    type="button"
                    className="btn-icon-tool"
                    onClick={() => onToggleStatus(book)}
                    data-tooltip={
                      isAvailable
                        ? t.books.detailsToBorrowed
                        : t.books.detailsToAvailable
                    }
                    aria-label={
                      isAvailable
                        ? t.books.detailsToBorrowed
                        : t.books.detailsToAvailable
                    }
                  >
                    <Icon name="loans" className="btn-icon-svg" />
                  </button>
                  <button
                    type="button"
                    className="btn-icon-primary"
                    onClick={() => {
                      onClose();
                      onEdit(book);
                    }}
                    data-tooltip={t.books.detailsEditData}
                    aria-label={t.books.detailsEditData}
                  >
                    <Icon name="edit" className="btn-icon-svg" />
                  </button>
                </>
              )}
              <button
                type="button"
                className="btn-icon-tool"
                onClick={onClose}
                data-tooltip={t.common.close}
                aria-label={t.common.close}
              >
                <Icon name="close" className="btn-icon-svg" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
