import { useMemo, useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import { useLanguage } from '../hooks/useLanguage';
import {
  DEFAULT_BOOK_COVER,
  getBookAttachmentUrl,
  getBookCoverUrl,
  isPdfAttachment,
} from '../utils/bookCovers';
import { Icon } from './Icons';
import { BookFormModal } from './BookFormModal';
import { BookDetailsModal } from './BookDetailsModal';
import { ConfirmModal } from './ConfirmModal';
import { CsvImportModal } from './CsvImportModal';
import { QrLabelModal } from './QrLabelModal';
import { downloadBooksCsvTemplate } from '../utils/csvParser';

const SORT_OPTION_KEYS = [
  'id',
  'title',
  'author',
  'category',
  'status',
  'createdAt',
];

function buildPageNumbers(currentPage, totalPages) {
  if (totalPages <= 1) {
    return totalPages === 1 ? [1] : [];
  }
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, idx) => idx + 1);
  }

  const pages = [1];
  const start = Math.max(2, currentPage - 1);
  const end = Math.min(totalPages - 1, currentPage + 1);

  if (start > 2) {
    pages.push('ellipsis-start');
  }
  for (let p = start; p <= end; p += 1) {
    pages.push(p);
  }
  if (end < totalPages - 1) {
    pages.push('ellipsis-end');
  }
  pages.push(totalPages);

  return pages;
}

export function BooksTable({
  books,
  totalCount,
  totalBooksOverall = 0,
  totalPages = 1,
  currentPage = 1,
  limit = 10,
  categories = [],
  isLoading,
  error,
  onRetry,
  onAddBook,
  onUpdateBook,
  onDeleteBook,
  onImportBooks,
  statusFilter,
  onStatusFilterChange,
  categoryFilter = 'الكل',
  onCategoryFilterChange,
  dateFrom = '',
  onDateFromChange,
  dateTo = '',
  onDateToChange,
  sortBy = 'id',
  onSortByChange,
  sortOrder = 'ASC',
  onSortOrderChange,
  onPageChange,
  onLimitChange,
  searchQuery,
  onSearchChange,
  onResetFilters,
  libraryName = 'المكتبة الذكية',
}) {
  const { hasPermission } = useAuth();
  const { language, t } = useLanguage();
  const isEn = language === 'en';
  const canCreate = hasPermission('can_create');
  const canEdit = hasPermission('can_edit');
  const canDelete = hasPermission('can_delete');

  const [formState, setFormState] = useState({ open: false, book: null });
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [viewMode, setViewMode] = useState('cards');
  const [previewBook, setPreviewBook] = useState(null);
  const [qrBook, setQrBook] = useState(null);
  const [bookToDelete, setBookToDelete] = useState(null);
  const [togglingBookId, setTogglingBookId] = useState(null);
  const [feedback, setFeedback] = useState({ type: '', text: '' });
  const filterOptions = ['الكل', 'متاح', 'معار'];

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    statusFilter !== 'الكل' ||
    categoryFilter !== 'الكل' ||
    dateFrom !== '' ||
    dateTo !== '' ||
    sortBy !== 'id' ||
    sortOrder !== 'ASC';

  const startIndex = totalCount === 0 ? 0 : (currentPage - 1) * limit + 1;
  const endIndex =
    totalCount === 0 ? 0 : Math.min(currentPage * limit, totalCount);

  const pageItems = useMemo(
    () => buildPageNumbers(currentPage, totalPages),
    [currentPage, totalPages]
  );

  const renderSubtitle = () => {
    if (isLoading && books.length === 0) {
      return t.books.loadingSubtitle;
    }
    if (error) {
      return t.books.errorSubtitle;
    }
    return t.books.paginationRange(startIndex, endIndex, totalCount);
  };

  const handleFormSubmit = async (payload, submittedTitle, uploadOptions) => {
    const titleText =
      submittedTitle ||
      (payload instanceof FormData ? String(payload.get('title') || '') : payload.title);

    if (formState.book) {
      await onUpdateBook(formState.book.id, payload, uploadOptions);
      setFeedback({
        type: 'success',
        text: t.books.toastUpdated(titleText),
      });
    } else {
      await onAddBook(payload, uploadOptions);
      onResetFilters();
      setFeedback({
        type: 'success',
        text: t.books.toastAdded(titleText),
      });
    }
  };

  const handleQuickToggleStatus = async (book) => {
    if (!canEdit) return;
    setTogglingBookId(book.id);
    setFeedback({ type: '', text: '' });
    const nextStatus = book.status === 'متاح' ? 'معار' : 'متاح';

    try {
      const updated = await onUpdateBook(book.id, {
        title: book.title,
        author: book.author,
        category: book.category,
        status: nextStatus,
        coverImage: book.coverImage || DEFAULT_BOOK_COVER,
      });
      if (previewBook?.id === book.id && updated) {
        setPreviewBook(updated);
      }
      setFeedback({
        type: 'success',
        text: t.books.toastStatusChanged(
          book.title,
          t.bookStatus[nextStatus] || nextStatus
        ),
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.message || t.books.toastStatusError,
      });
    } finally {
      setTogglingBookId(null);
    }
  };

  const handleDeleteConfirm = async () => {
    const target = bookToDelete;
    await onDeleteBook(target.id);
    setFeedback({
      type: 'success',
      text: t.books.toastDeleted(target.title),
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
            data-tooltip={t.common.close}
            aria-label={t.common.close}
          >
            <Icon name="close" className="btn-icon-svg--sm" />
          </button>
        </div>
      )}

      <section className="panel" aria-labelledby="books-table-heading">
        <div className="panel__header">
          <div>
            <h2 id="books-table-heading" className="panel__title">
              {t.books.heading}
            </h2>
            <p className="panel__subtitle">{renderSubtitle()}</p>
          </div>

          <div className="panel__actions">
            <div
              className="filter-pills"
              role="group"
              aria-label={t.books.filterAria}
            >
              {filterOptions.map((option) => (
                <button
                  key={option}
                  type="button"
                  disabled={Boolean(error)}
                  className={`filter-pill ${
                    statusFilter === option ? 'filter-pill--active' : ''
                  }`}
                  onClick={() => onStatusFilterChange(option)}
                >
                  {t.bookStatus[option] || option}
                </button>
              ))}
            </div>

            <div className="view-mode-switch" role="group" aria-label={isEn ? 'View mode' : 'طريقة العرض'}>
              <button
                type="button"
                className={`view-mode-btn ${viewMode === 'cards' ? 'view-mode-btn--active' : ''}`}
                onClick={() => setViewMode('cards')}
              >
                <Icon name="dashboard" className="chip-icon" />
                <span>{isEn ? 'Cards' : 'بطاقات'}</span>
              </button>
              <button
                type="button"
                className={`view-mode-btn ${viewMode === 'table' ? 'view-mode-btn--active' : ''}`}
                onClick={() => setViewMode('table')}
              >
                <Icon name="books" className="chip-icon" />
                <span>{isEn ? 'Table' : 'جدول'}</span>
              </button>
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
              <>
                <button
                  type="button"
                  className="btn-secondary btn-with-icon"
                  onClick={downloadBooksCsvTemplate}
                  disabled={isLoading}
                >
                  <Icon name="download" className="btn-action__icon" />
                  <span>
                    {isEn ? 'CSV Template' : 'تنزيل نموذج CSV'}
                  </span>
                </button>

                <button
                  type="button"
                  className="btn-secondary btn-with-icon"
                  onClick={() => setIsImportModalOpen(true)}
                  disabled={isLoading}
                >
                  <Icon name="upload" className="btn-action__icon" />
                  <span>
                    {isEn ? 'Import CSV' : 'استيراد من CSV'}
                  </span>
                </button>

                <button
                  type="button"
                  className="btn-icon-primary"
                  onClick={() => setFormState({ open: true, book: null })}
                  data-tooltip={t.books.addBook}
                  aria-label={t.books.addBook}
                >
                  <Icon name="book-plus" className="btn-icon-svg" />
                </button>
              </>
            )}
          </div>
        </div>

        <div className="panel__toolbar panel__toolbar--advanced">
          <div className="books-filters-row">
            <label
              className="table-search table-search--flex"
              aria-label={t.books.searchAria}
            >
              <Icon name="search" className="table-search__icon" />
              <input
                type="search"
                value={searchQuery}
                onChange={(event) => onSearchChange(event.target.value)}
                placeholder={t.books.searchPlaceholder}
                className="table-search__input"
              />
            </label>

            <div className="filter-control-group">
              <label
                htmlFor="books-category-filter"
                className="filter-control__label"
              >
                {t.books.categoryFilterLabel}
              </label>
              <select
                id="books-category-filter"
                value={categoryFilter}
                onChange={(event) =>
                  onCategoryFilterChange?.(event.target.value)
                }
                className="filter-control__select"
              >
                <option value="الكل">{t.books.allCategories}</option>
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="filter-control-group">
              <label htmlFor="books-date-from" className="filter-control__label">
                {t.books.dateFromLabel}
              </label>
              <input
                id="books-date-from"
                type="date"
                value={dateFrom}
                max={dateTo || undefined}
                onChange={(event) => onDateFromChange?.(event.target.value)}
                className="filter-control__input"
              />
            </div>

            <div className="filter-control-group">
              <label htmlFor="books-date-to" className="filter-control__label">
                {t.books.dateToLabel}
              </label>
              <input
                id="books-date-to"
                type="date"
                value={dateTo}
                min={dateFrom || undefined}
                onChange={(event) => onDateToChange?.(event.target.value)}
                className="filter-control__input"
              />
            </div>

            <div className="filter-control-group">
              <label htmlFor="books-sort-by" className="filter-control__label">
                {t.books.sortByLabel}
              </label>
              <select
                id="books-sort-by"
                value={sortBy}
                onChange={(event) => onSortByChange?.(event.target.value)}
                className="filter-control__select"
              >
                {SORT_OPTION_KEYS.map((key) => (
                  <option key={key} value={key}>
                    {t.books.sortOptions[key]}
                  </option>
                ))}
              </select>
            </div>

            <div className="filter-control-group">
              <label
                htmlFor="books-sort-order"
                className="filter-control__label"
              >
                {t.books.sortOrderLabel}
              </label>
              <select
                id="books-sort-order"
                value={sortOrder}
                onChange={(event) => onSortOrderChange?.(event.target.value)}
                className="filter-control__select"
              >
                <option value="ASC">{t.books.orderAsc}</option>
                <option value="DESC">{t.books.orderDesc}</option>
              </select>
            </div>

            <button
              type="button"
              className="btn-secondary btn-with-icon filter-reset-btn"
              onClick={onResetFilters}
              disabled={!hasActiveFilters}
            >
              <Icon name="reset" className="btn-action__icon" />
              <span>{t.books.resetAllFilters}</span>
            </button>
          </div>
        </div>

        {isLoading && books.length === 0 ? (
          <div className="panel-state" role="status" aria-live="polite">
            <span className="spinner" aria-hidden="true" />
            <p className="panel-state__title">{t.books.loadingTitle}</p>
            <p className="panel-state__desc">{t.books.loadingDesc}</p>
          </div>
        ) : error ? (
          <div className="panel-state panel-state--error" role="alert">
            <p className="panel-state__title">{t.books.errorTitle}</p>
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
          <>
            {viewMode === 'cards' ? (
              books.length > 0 ? (
                <div className="books-cards-grid">
                  {books.map((book) => {
                    const isAvailable = book.status === 'متاح';
                    const isToggling = togglingBookId === book.id;
                    const attachmentUrl = getBookAttachmentUrl(book);
                    const isPdf = isPdfAttachment(book.filePath);
                    return (
                      <article key={book.id} className="book-shelf-card">
                        <div className="book-shelf-card__cover-stage">
                          <button
                            type="button"
                            className="book-shelf-card__cover-btn"
                            onClick={() => setPreviewBook(book)}
                            title={t.books.previewBookTitle}
                          >
                            <img
                              src={getBookCoverUrl(book)}
                              alt={t.books.coverAlt(book.title)}
                              className="book-shelf-card__cover"
                              onError={(event) => {
                                event.currentTarget.src = DEFAULT_BOOK_COVER;
                              }}
                            />
                          </button>

                          <span className="book-shelf-card__id">#{book.id}</span>

                          <span
                            className={`status-badge book-shelf-card__status ${
                              isAvailable
                                ? 'status-badge--available'
                                : 'status-badge--borrowed'
                            }`}
                          >
                            <span className="status-badge__dot" aria-hidden="true" />
                            {t.bookStatus[book.status] || book.status}
                          </span>
                        </div>

                        <div className="book-shelf-card__body">
                          <div className="book-shelf-card__chips">
                            <span className="category-chip">
                              <Icon name="bookmark" className="chip-icon" />
                              <span>{book.category}</span>
                            </span>
                            {attachmentUrl && (
                              <a
                                href={attachmentUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className={`book-attachment-pill ${isPdf ? 'book-attachment-pill--pdf' : ''}`}
                                title={isEn ? 'Open saved attachment' : 'فتح المرفق المحفوظ'}
                              >
                                <Icon
                                  name={isPdf ? 'file-pdf' : 'paperclip'}
                                  className="chip-icon"
                                />
                                <span>{isPdf ? 'PDF' : isEn ? 'File' : 'مرفق'}</span>
                              </a>
                            )}
                          </div>

                          <h3 className="book-shelf-card__title">{book.title}</h3>
                          <p className="book-shelf-card__author">{book.author}</p>
                        </div>

                        <div className="book-shelf-card__footer">
                          <button
                            type="button"
                            className="btn-action btn-action--view btn-action--icon-only"
                            onClick={() => setPreviewBook(book)}
                            title={t.common.preview}
                            aria-label={t.books.previewAria(book.title)}
                          >
                            <Icon name="eye" className="btn-action__icon" />
                          </button>

                          <button
                            type="button"
                            className="btn-action btn-action--qr btn-action--icon-only"
                            onClick={() => setQrBook(book)}
                            title={isEn ? 'Generate QR Code' : 'توليد رمز QR'}
                            aria-label={isEn ? `QR code for ${book.title}` : `رمز QR للكتاب ${book.title}`}
                          >
                            <Icon name="qr" className="btn-action__icon" />
                          </button>

                          {canEdit && (
                            <button
                              type="button"
                              className="btn-quick-toggle btn-quick-toggle--icon"
                              onClick={() => handleQuickToggleStatus(book)}
                              disabled={isToggling}
                              title={
                                isAvailable
                                  ? t.books.quickToBorrowed
                                  : t.books.quickToAvailable
                              }
                              aria-label={
                                isAvailable
                                  ? t.books.quickToBorrowed
                                  : t.books.quickToAvailable
                              }
                            >
                              {isToggling ? (
                                <span
                                  className="spinner spinner--xs"
                                  aria-hidden="true"
                                />
                              ) : (
                                <Icon
                                  name="loans"
                                  className="btn-icon-svg--sm"
                                />
                              )}
                            </button>
                          )}

                          {canEdit && (
                            <button
                              type="button"
                              className="btn-action btn-action--edit btn-action--icon-only"
                              onClick={() => setFormState({ open: true, book })}
                              title={t.common.edit}
                              aria-label={t.books.editAria(book.title)}
                            >
                              <Icon name="edit" className="btn-action__icon" />
                            </button>
                          )}

                          {canDelete && (
                            <button
                              type="button"
                              className="btn-action btn-action--delete btn-action--icon-only"
                              onClick={() => setBookToDelete(book)}
                              title={t.common.delete}
                              aria-label={t.books.deleteAria(book.title)}
                            >
                              <Icon name="trash" className="btn-action__icon" />
                            </button>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              ) : (
                <div className="panel-state">
                  <div className="empty-state-box">
                    <Icon name="search" className="empty-state-box__icon" />
                    {totalBooksOverall === 0 && !hasActiveFilters ? (
                      <p className="empty-state-box__title">
                        {t.books.emptyServer}
                      </p>
                    ) : (
                      <>
                        <p className="empty-state-box__title">
                          {t.books.emptyMatch}
                        </p>
                        <p className="empty-state-box__desc">
                          {t.books.emptyMatchDesc}
                        </p>
                        {hasActiveFilters && (
                          <button
                            type="button"
                            className="btn-secondary btn-with-icon"
                            onClick={onResetFilters}
                          >
                            <Icon name="reset" className="btn-action__icon" />
                            <span>{t.books.resetAllFilters}</span>
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </div>
              )
            ) : (
              <div className="table-wrapper">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th scope="col">#</th>
                      <th scope="col">{t.books.colBook}</th>
                      <th scope="col">{t.books.colAuthor}</th>
                      <th scope="col">{t.books.colCategory}</th>
                      <th scope="col">{t.books.colStatus}</th>
                      <th scope="col">{t.common.actions}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {books.length > 0 ? (
                      books.map((book) => {
                        const isAvailable = book.status === 'متاح';
                        const isToggling = togglingBookId === book.id;
                        const attachmentUrl = getBookAttachmentUrl(book);
                        const isPdf = isPdfAttachment(book.filePath);
                        return (
                          <tr key={book.id}>
                            <td className="data-table__index">#{book.id}</td>
                            <td>
                              <div className="book-media-cell">
                                <button
                                  type="button"
                                  className="book-media-btn"
                                  onClick={() => setPreviewBook(book)}
                                  title={t.books.previewBookTitle}
                                >
                                  <img
                                    src={getBookCoverUrl(book)}
                                    alt={t.books.coverAlt(book.title)}
                                    className="book-cover-thumb"
                                    onError={(event) => {
                                      event.currentTarget.src = DEFAULT_BOOK_COVER;
                                    }}
                                  />
                                  <span className="data-table__book-title">
                                    {book.title}
                                  </span>
                                </button>
                                {attachmentUrl && (
                                  <a
                                    href={attachmentUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className={`book-attachment-pill ${isPdf ? 'book-attachment-pill--pdf' : ''}`}
                                    title={isEn ? 'Open saved attachment' : 'فتح المرفق المحفوظ'}
                                  >
                                    <Icon
                                      name={isPdf ? 'file-pdf' : 'paperclip'}
                                      className="chip-icon"
                                    />
                                    <span>{isPdf ? 'PDF' : isEn ? 'File' : 'مرفق'}</span>
                                  </a>
                                )}
                              </div>
                            </td>
                            <td>{book.author}</td>
                            <td>
                              <span className="category-chip">
                                <Icon name="bookmark" className="chip-icon" />
                                <span>{book.category}</span>
                              </span>
                            </td>
                            <td>
                              <div className="status-toggle-cell">
                                <span
                                  className={`status-badge ${
                                    isAvailable
                                      ? 'status-badge--available'
                                      : 'status-badge--borrowed'
                                  }`}
                                >
                                  <span
                                    className="status-badge__dot"
                                    aria-hidden="true"
                                  />
                                  {t.bookStatus[book.status] || book.status}
                                </span>
                                {canEdit && (
                                  <button
                                    type="button"
                                    className="btn-quick-toggle btn-quick-toggle--icon"
                                    onClick={() => handleQuickToggleStatus(book)}
                                    disabled={isToggling}
                                    title={
                                      isAvailable
                                        ? t.books.quickToBorrowed
                                        : t.books.quickToAvailable
                                    }
                                    aria-label={
                                      isAvailable
                                        ? t.books.quickToBorrowed
                                        : t.books.quickToAvailable
                                    }
                                  >
                                    {isToggling ? (
                                      <span
                                        className="spinner spinner--xs"
                                        aria-hidden="true"
                                      />
                                    ) : (
                                      <Icon
                                        name="loans"
                                        className="btn-icon-svg--sm"
                                      />
                                    )}
                                  </button>
                                )}
                              </div>
                            </td>
                            <td>
                              <div className="table-actions">
                                <button
                                  type="button"
                                  className="btn-action btn-action--view btn-action--icon-only"
                                  onClick={() => setPreviewBook(book)}
                                  title={t.common.preview}
                                  aria-label={t.books.previewAria(book.title)}
                                >
                                  <Icon name="eye" className="btn-action__icon" />
                                </button>
                                <button
                                  type="button"
                                  className="btn-action btn-action--qr btn-action--icon-only"
                                  onClick={() => setQrBook(book)}
                                  title={isEn ? 'Generate QR Code' : 'توليد رمز QR'}
                                  aria-label={isEn ? `QR code for ${book.title}` : `رمز QR للكتاب ${book.title}`}
                                >
                                  <Icon name="qr" className="btn-action__icon" />
                                </button>
                                {canEdit && (
                                  <button
                                    type="button"
                                    className="btn-action btn-action--edit btn-action--icon-only"
                                    onClick={() =>
                                      setFormState({ open: true, book })
                                    }
                                    title={t.common.edit}
                                    aria-label={t.books.editAria(book.title)}
                                  >
                                    <Icon
                                      name="edit"
                                      className="btn-action__icon"
                                    />
                                  </button>
                                )}
                                {canDelete && (
                                  <button
                                    type="button"
                                    className="btn-action btn-action--delete btn-action--icon-only"
                                    onClick={() => setBookToDelete(book)}
                                    title={t.common.delete}
                                    aria-label={t.books.deleteAria(book.title)}
                                  >
                                    <Icon
                                      name="trash"
                                      className="btn-action__icon"
                                    />
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    ) : (
                      <tr>
                        <td colSpan={6} className="data-table__empty">
                          <div className="empty-state-box">
                            <Icon name="search" className="empty-state-box__icon" />
                            {totalBooksOverall === 0 && !hasActiveFilters ? (
                              <p className="empty-state-box__title">
                                {t.books.emptyServer}
                              </p>
                            ) : (
                              <>
                                <p className="empty-state-box__title">
                                  {t.books.emptyMatch}
                                </p>
                                <p className="empty-state-box__desc">
                                  {t.books.emptyMatchDesc}
                                </p>
                                {hasActiveFilters && (
                                  <button
                                    type="button"
                                    className="btn-secondary btn-with-icon"
                                    onClick={onResetFilters}
                                  >
                                    <Icon
                                      name="reset"
                                      className="btn-action__icon"
                                    />
                                    <span>{t.books.resetAllFilters}</span>
                                  </button>
                                )}
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}

            <div className="pagination-bar" aria-label={t.books.heading}>
              <div className="pagination-bar__meta">
                <span className="pagination-bar__summary">
                  {t.books.paginationRange(startIndex, endIndex, totalCount)}
                </span>
                <label className="pagination-bar__limit">
                  <span>{t.books.perPageLabel}</span>
                  <select
                    value={limit}
                    onChange={(event) => onLimitChange?.(event.target.value)}
                    className="filter-control__select filter-control__select--compact"
                    disabled={isLoading}
                  >
                    <option value={5}>5</option>
                    <option value={10}>10</option>
                    <option value={20}>20</option>
                  </select>
                </label>
              </div>

              <div className="pagination-bar__controls">
                <button
                  type="button"
                  className="pagination-btn"
                  onClick={() => onPageChange?.(currentPage - 1)}
                  disabled={currentPage <= 1 || isLoading}
                >
                  {t.books.prevPage}
                </button>

                <div className="pagination-bar__pages">
                  {pageItems.map((item) =>
                    typeof item === 'string' ? (
                      <span key={item} className="pagination-ellipsis">
                        ...
                      </span>
                    ) : (
                      <button
                        key={item}
                        type="button"
                        className={`pagination-page-btn ${
                          item === currentPage
                            ? 'pagination-page-btn--active'
                            : ''
                        }`}
                        onClick={() => onPageChange?.(item)}
                        disabled={isLoading || item === currentPage}
                        aria-current={item === currentPage ? 'page' : undefined}
                        aria-label={t.books.pageNumberAria(item)}
                      >
                        {item}
                      </button>
                    )
                  )}
                </div>

                <button
                  type="button"
                  className="pagination-btn"
                  onClick={() => onPageChange?.(currentPage + 1)}
                  disabled={
                    currentPage >= totalPages || totalPages === 0 || isLoading
                  }
                >
                  {t.books.nextPage}
                </button>
              </div>
            </div>
          </>
        )}
      </section>

      {previewBook && (
        <BookDetailsModal
          book={previewBook}
          canEdit={canEdit}
          onClose={() => setPreviewBook(null)}
          onEdit={(selectedBook) =>
            setFormState({ open: true, book: selectedBook })
          }
          onToggleStatus={handleQuickToggleStatus}
        />
      )}

      {formState.open &&
        ((formState.book && canEdit) || (!formState.book && canCreate)) && (
          <BookFormModal
            key={formState.book ? `edit-${formState.book.id}` : 'add-new'}
            book={formState.book}
            onClose={() => setFormState({ open: false, book: null })}
            onSubmit={handleFormSubmit}
          />
        )}

      {bookToDelete && canDelete && (
        <ConfirmModal
          key={`delete-book-${bookToDelete.id}`}
          title={t.books.deleteTitle}
          subtitle={t.books.deleteSubtitle}
          message={
            <>
              {t.books.deletePrefix} <strong>«{bookToDelete.title}»</strong>{' '}
              {t.books.deleteByAuthor} <span>{bookToDelete.author}</span>
              {t.common.questionMark}
            </>
          }
          loadingLabel={t.common.deleting}
          onClose={() => setBookToDelete(null)}
          onConfirm={handleDeleteConfirm}
        />
      )}
      {isImportModalOpen && canCreate && (
        <CsvImportModal
          onClose={() => setIsImportModalOpen(false)}
          onImport={async (rows) => {
            const report = await onImportBooks(rows);
            if (report?.insertedCount > 0) {
              setFeedback({
                type: 'success',
                text: isEn
                  ? `Imported ${report.insertedCount} books (${report.skippedCount} skipped).`
                  : `تم استيراد ${report.insertedCount} كتاب بنجاح (تخطي ${report.skippedCount}).`,
              });
            }
            return report;
          }}
        />
      )}
      {qrBook && (
        <QrLabelModal
          book={qrBook}
          libraryName={libraryName}
          onClose={() => setQrBook(null)}
        />
      )}
    </>
  );
}
