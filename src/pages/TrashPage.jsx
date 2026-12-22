import { useState } from 'react';
import { useLanguage } from '../hooks/useLanguage';
import { DEFAULT_BOOK_COVER, getBookCoverUrl } from '../utils/bookCovers';
import { ConfirmModal } from '../components/ConfirmModal';
import { Icon } from '../components/Icons';

function formatDeletedDate(rawDate, isEn) {
  if (!rawDate) return '-';
  const text = String(rawDate).trim();
  const normalized = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(text)
    ? `${text.replace(' ', 'T')}Z`
    : text;
  const parsed = new Date(normalized);
  if (Number.isNaN(parsed.getTime())) return text;
  return parsed.toLocaleString(isEn ? 'en-US' : 'ar-SA', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

export function TrashPage({
  trashedBooks = [],
  isLoading,
  error,
  onRetry,
  onRestore,
  onPermanentDelete,
}) {
  const { language, t } = useLanguage();
  const isEn = language === 'en';
  const [restoringId, setRestoringId] = useState(null);
  const [bookToPermanentDelete, setBookToPermanentDelete] = useState(null);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const handleRestore = async (book) => {
    setRestoringId(book.id);
    setFeedback({ type: '', text: '' });
    try {
      await onRestore(book.id);
      setFeedback({
        type: 'success',
        text: isEn
          ? `Restored «${book.title}» back to catalog.`
          : `تمت استعادة كتاب «${book.title}» إلى الفهرس بنجاح.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text:
          err.message ||
          (isEn ? 'Failed to restore book.' : 'تعذر استعادة الكتاب.'),
      });
    } finally {
      setRestoringId(null);
    }
  };

  const handlePermanentDeleteConfirm = async () => {
    const target = bookToPermanentDelete;
    await onPermanentDelete(target.id);
    setFeedback({
      type: 'success',
      text: isEn
        ? `Permanently deleted «${target.title}».`
        : `تم الحذف النهائي لكتاب «${target.title}» من قاعدة البيانات.`,
    });
  };

  return (
    <>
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
            aria-label={t.common.close}
          >
            <Icon name="close" className="btn-icon-svg--sm" />
          </button>
        </div>
      )}

      <section className="panel" aria-labelledby="trash-heading">
        <div className="panel__header">
          <div>
            <h2 id="trash-heading" className="panel__title">
              {isEn ? 'Archive / Trash Bin' : 'الأرشيف / سلة المهملات'}
            </h2>
            <p className="panel__subtitle">
              {isEn
                ? `${trashedBooks.length} soft-deleted records available to restore or permanently remove`
                : `يوجد ${trashedBooks.length} سجل محذوف مؤقتاً يمكن استعادته أو حذفه نهائياً`}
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
          </div>
        </div>

        {isLoading && trashedBooks.length === 0 ? (
          <div className="panel-state" role="status" aria-live="polite">
            <span className="spinner" aria-hidden="true" />
            <p className="panel-state__title">
              {isEn ? 'Loading trash...' : 'جاري جلب السجلات المحذوفة...'}
            </p>
          </div>
        ) : error ? (
          <div className="panel-state panel-state--error" role="alert">
            <p className="panel-state__title">
              {isEn ? 'Could not load trash bin' : 'تعذر تحميل سلة المهملات'}
            </p>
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
                  <th scope="col">#</th>
                  <th scope="col">{t.books.colBook}</th>
                  <th scope="col">{t.books.colAuthor}</th>
                  <th scope="col">{t.books.colCategory}</th>
                  <th scope="col">{isEn ? 'Deleted At' : 'تاريخ الحذف'}</th>
                  <th scope="col">{t.common.actions}</th>
                </tr>
              </thead>
              <tbody>
                {trashedBooks.length > 0 ? (
                  trashedBooks.map((book) => {
                    const isRestoring = restoringId === book.id;
                    return (
                      <tr key={book.id}>
                        <td className="data-table__index">#{book.id}</td>
                        <td>
                          <div className="book-media-cell">
                            <img
                              src={getBookCoverUrl(book)}
                              alt={book.title}
                              className="book-cover-thumb"
                              onError={(event) => {
                                event.currentTarget.src = DEFAULT_BOOK_COVER;
                              }}
                            />
                            <span className="data-table__book-title">
                              {book.title}
                            </span>
                          </div>
                        </td>
                        <td>{book.author}</td>
                        <td>
                          <span className="category-chip">
                            <Icon name="bookmark" className="chip-icon" />
                            <span>{book.category}</span>
                          </span>
                        </td>
                        <td className="audit-time-cell">
                          {formatDeletedDate(book.deletedAt, isEn)}
                        </td>
                        <td>
                          <div className="table-actions">
                            <button
                              type="button"
                              className="btn-action btn-action--return"
                              onClick={() => handleRestore(book)}
                              disabled={isRestoring}
                            >
                              {isRestoring ? (
                                <span
                                  className="spinner spinner--xs"
                                  aria-hidden="true"
                                />
                              ) : (
                                <Icon name="reset" className="btn-action__icon" />
                              )}
                              <span>{isEn ? 'Restore' : 'استعادة'}</span>
                            </button>

                            <button
                              type="button"
                              className="btn-action btn-action--delete"
                              onClick={() => setBookToPermanentDelete(book)}
                              disabled={isRestoring}
                            >
                              <Icon name="trash" className="btn-action__icon" />
                              <span>
                                {isEn ? 'Delete Permanently' : 'حذف نهائي'}
                              </span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={6} className="data-table__empty">
                      <div className="empty-state-box">
                        <Icon name="trash" className="empty-state-box__icon" />
                        <p className="empty-state-box__title">
                          {isEn
                            ? 'Trash bin is empty.'
                            : 'سلة المهملات فارغة حالياً.'}
                        </p>
                        <p className="empty-state-box__desc">
                          {isEn
                            ? 'Any soft-deleted books will appear here for recovery or permanent deletion.'
                            : 'أي كتاب يتم حذفه من القائمة سيظهر هنا لإمكانية استعادته أو حذفه نهائياً.'}
                        </p>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {bookToPermanentDelete && (
        <ConfirmModal
          key={`perm-delete-${bookToPermanentDelete.id}`}
          title={
            isEn ? 'Confirm Permanent Deletion' : 'تأكيد الحذف النهائي من القاعدة'
          }
          subtitle={
            isEn
              ? 'This action cannot be undone and removes attached files permanently.'
              : 'تحذير: لا يمكن التراجع عن هذا الإجراء وسيُحذف السجل ومرفقاته نهائياً.'
          }
          message={
            isEn ? (
              <>
                Are you sure you want to permanently delete{' '}
                <strong>«{bookToPermanentDelete.title}»</strong>?
              </>
            ) : (
              <>
                هل أنت متأكد من الحذف النهائي للكتاب{' '}
                <strong>«{bookToPermanentDelete.title}»</strong>؟
              </>
            )
          }
          confirmLabel={isEn ? 'Delete Permanently' : 'تأكيد الحذف النهائي'}
          loadingLabel={t.common.deleting}
          onClose={() => setBookToPermanentDelete(null)}
          onConfirm={handlePermanentDeleteConfirm}
        />
      )}
    </>
  );
}
