import { useEffect, useMemo, useRef, useState } from 'react';
import { useLanguage } from '../hooks/useLanguage';
import {
  BOOK_COVER_PRESETS,
  DEFAULT_BOOK_COVER,
  getBookCoverUrl,
  isImageAttachment,
  resolveMediaUrl,
} from '../utils/bookCovers';
import { validateBookForm } from '../utils/formValidation';
import { FieldError } from './FieldError';
import { FileUploadDropzone } from './FileUploadDropzone';
import { Icon } from './Icons';

export function BookFormModal({ book = null, onClose, onSubmit }) {
  const { language, t } = useLanguage();
  const isEn = language === 'en';
  const isEditMode = Boolean(book);
  const [formData, setFormData] = useState(() => ({
    title: book?.title || '',
    author: book?.author || '',
    category: book?.category || '',
    status: book?.status || 'متاح',
    coverImage:
      book?.coverImage && book.coverImage.startsWith('/covers/')
        ? book.coverImage
        : DEFAULT_BOOK_COVER,
  }));
  const [attachmentFile, setAttachmentFile] = useState(null);
  const [removeAttachment, setRemoveAttachment] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(null);
  const [formError, setFormError] = useState('');
  const [isNetworkDiagnostic, setIsNetworkDiagnostic] = useState(false);
  const [uploadNotice, setUploadNotice] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const uploadAbortControllerRef = useRef(null);

  const selectedPreviewUrl = useMemo(() => {
    if (!attachmentFile || attachmentFile.type === 'application/pdf') {
      return '';
    }
    return URL.createObjectURL(attachmentFile);
  }, [attachmentFile]);

  useEffect(() => {
    return () => {
      if (selectedPreviewUrl) {
        URL.revokeObjectURL(selectedPreviewUrl);
      }
    };
  }, [selectedPreviewUrl]);

  useEffect(() => {
    return () => {
      uploadAbortControllerRef.current?.abort();
    };
  }, []);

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
    const errors = validateBookForm(nextState, isEn);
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

  const handleFileSelect = (file) => {
    setAttachmentFile(file);
    setRemoveAttachment(false);
    setFieldErrors((prev) => ({ ...prev, attachment: '' }));
    if (formError) setFormError('');
    if (uploadNotice) setUploadNotice('');
    setIsNetworkDiagnostic(false);
  };

  const handleFileRemove = () => {
    if (attachmentFile) {
      setAttachmentFile(null);
    } else if (book?.filePath) {
      setRemoveAttachment(true);
    }
    setFieldErrors((prev) => ({ ...prev, attachment: '' }));
    if (formError) setFormError('');
    if (uploadNotice) setUploadNotice('');
    setIsNetworkDiagnostic(false);
  };

  const handleCancelUpload = () => {
    if (!uploadAbortControllerRef.current) return;
    uploadAbortControllerRef.current.abort();
    uploadAbortControllerRef.current = null;
    setIsSubmitting(false);
    setUploadProgress(null);
    setFormError('');
    setIsNetworkDiagnostic(false);
    setUploadNotice(
      isEn
        ? 'Upload cancelled by user. You can pick another file or retry.'
        : 'تم إلغاء رفع الملف بناءً على طلبك. يمكنك اختيار ملف آخر أو إعادة المحاولة.'
    );
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    const cleanFields = {
      title: formData.title.trim(),
      author: formData.author.trim(),
      category: formData.category.trim(),
      status: formData.status,
      coverImage: formData.coverImage.trim() || DEFAULT_BOOK_COVER,
    };

    const validationErrors = validateBookForm(cleanFields, isEn);
    if (Object.keys(validationErrors).length > 0) {
      setFieldErrors(validationErrors);
      setFormError(isEn ? 'Please fix the highlighted fields' : 'يرجى تصحيح الأخطاء');
      setIsNetworkDiagnostic(false);
      return;
    }

    const body = new FormData();
    body.append('title', cleanFields.title);
    body.append('author', cleanFields.author);
    body.append('category', cleanFields.category);
    body.append('status', cleanFields.status);
    body.append('coverImage', cleanFields.coverImage);
    if (removeAttachment) {
      body.append('removeAttachment', 'true');
    }
    if (attachmentFile) {
      body.append('attachment', attachmentFile);
    }

    const controller = new AbortController();
    uploadAbortControllerRef.current = controller;

    setIsSubmitting(true);
    setUploadProgress(attachmentFile ? 0 : null);
    setFormError('');
    setIsNetworkDiagnostic(false);
    setUploadNotice('');
    setFieldErrors({});

    try {
      await onSubmit(body, cleanFields.title, {
        signal: controller.signal,
        onUploadProgress: attachmentFile
          ? ({ percent }) => setUploadProgress(percent)
          : undefined,
      });
      uploadAbortControllerRef.current = null;
      onClose();
    } catch (err) {
      uploadAbortControllerRef.current = null;
      if (err?.name === 'AbortError') {
        setUploadNotice(
          isEn
            ? 'Upload cancelled by user.'
            : 'تم إلغاء رفع الملف بنجاح.'
        );
        return;
      }
      if (err?.fieldErrors) {
        setFieldErrors(err.fieldErrors);
      }
      setIsNetworkDiagnostic(err?.category === 'state_sync');
      setFormError(err?.message || t.books.saveError);
    } finally {
      setIsSubmitting(false);
      setUploadProgress(null);
    }
  };

  const previewCoverSrc =
    selectedPreviewUrl ||
    (!removeAttachment && isImageAttachment(book?.filePath)
      ? getBookCoverUrl(book)
      : resolveMediaUrl(formData.coverImage) || DEFAULT_BOOK_COVER);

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
        className="modal modal--wide"
        role="dialog"
        aria-modal="true"
        aria-labelledby="book-form-modal-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="modal__header">
          <div>
            <h3 id="book-form-modal-title" className="modal__title">
              {isEditMode ? t.books.formEditTitle : t.books.formAddTitle}
            </h3>
            <p className="modal__subtitle">
              {isEditMode ? t.books.formEditSubtitle : t.books.formAddSubtitle}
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
            <div
              className={`form-alert form-alert--with-icon ${
                isNetworkDiagnostic ? 'form-alert--diagnostic' : ''
              }`}
              role="alert"
            >
              <Icon name="alert-triangle" className="btn-action__icon" />
              <div className="form-alert__stack">
                <span>{formError}</span>
                {isNetworkDiagnostic && (
                  <small className="form-alert__hint">
                    {isEn
                      ? 'Network diagnostic: verify internet/server connection and try submitting again.'
                      : 'تشخيص الشبكة: تحقق من استقرار الاتصال بالإنترنت وتشغيل الخادم ثم أعد الإرسال.'}
                  </small>
                )}
              </div>
            </div>
          )}

          {uploadNotice && (
            <div className="form-notice form-alert--with-icon" role="status">
              <Icon name="info" className="btn-action__icon" />
              <span>{uploadNotice}</span>
            </div>
          )}

          <div className="cover-picker">
            <div className="cover-picker__preview-box">
              <img
                src={previewCoverSrc}
                alt={t.books.coverPreviewAlt}
                className="cover-picker__preview"
                onError={(event) => {
                  event.currentTarget.src = DEFAULT_BOOK_COVER;
                }}
              />
            </div>

            <div className="cover-picker__controls">
              <span className="form-field__label">
                {t.books.coverPickerLabel}
              </span>
              <div className="cover-presets">
                {BOOK_COVER_PRESETS.map((preset) => {
                  const presetLabel = t.coverPresets[preset.id] || preset.label;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      className={`cover-preset-btn ${
                        formData.coverImage === preset.url
                          ? 'cover-preset-btn--active'
                          : ''
                      }`}
                      onClick={() =>
                        setFormData((prev) => ({
                          ...prev,
                          coverImage: preset.url,
                        }))
                      }
                      disabled={isSubmitting}
                      title={presetLabel}
                    >
                      <img src={preset.url} alt={presetLabel} />
                      <span>{presetLabel}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="form-field">
            <span className="form-field__label">
              {isEn ? 'Book Cover or PDF Attachment' : 'صورة الغلاف أو مرفق الكتاب (PDF / صورة)'}
            </span>
            <FileUploadDropzone
              file={attachmentFile}
              existingFilePath={book?.filePath || ''}
              removeExisting={removeAttachment}
              onFileSelect={handleFileSelect}
              onRemove={handleFileRemove}
              externalError={fieldErrors.attachment || ''}
              isUploading={isSubmitting && Boolean(attachmentFile)}
              uploadProgress={uploadProgress}
              onCancelUpload={handleCancelUpload}
              disabled={isSubmitting}
              isEn={isEn}
            />
          </div>

          <div className="form-field">
            <label htmlFor="book-title-input" className="form-field__label">
              {t.books.bookTitleLabel}
            </label>
            <input
              id="book-title-input"
              type="text"
              value={formData.title}
              onChange={handleChange('title')}
              onBlur={handleBlur('title')}
              placeholder={t.books.bookTitlePlaceholder}
              className={`form-field__control ${fieldErrors.title ? 'form-field__control--error' : ''}`}
              disabled={isSubmitting}
              autoFocus
              required
            />
            <FieldError error={fieldErrors.title} />
          </div>

          <div className="form-field">
            <label htmlFor="book-author-input" className="form-field__label">
              {t.books.authorLabel}
            </label>
            <input
              id="book-author-input"
              type="text"
              value={formData.author}
              onChange={handleChange('author')}
              onBlur={handleBlur('author')}
              placeholder={t.books.authorPlaceholder}
              className={`form-field__control ${fieldErrors.author ? 'form-field__control--error' : ''}`}
              disabled={isSubmitting}
              required
            />
            <FieldError error={fieldErrors.author} />
          </div>

          <div className="form-row">
            <div className="form-field">
              <label
                htmlFor="book-category-input"
                className="form-field__label"
              >
                {t.books.categoryLabel}
              </label>
              <input
                id="book-category-input"
                type="text"
                value={formData.category}
                onChange={handleChange('category')}
                onBlur={handleBlur('category')}
                placeholder={t.books.categoryPlaceholder}
                className={`form-field__control ${fieldErrors.category ? 'form-field__control--error' : ''}`}
                disabled={isSubmitting}
                required
              />
              <FieldError error={fieldErrors.category} />
            </div>

            <div className="form-field">
              <label htmlFor="book-status-select" className="form-field__label">
                {t.books.statusLabel}
              </label>
              <select
                id="book-status-select"
                value={formData.status}
                onChange={handleChange('status')}
                className={`form-field__control ${fieldErrors.status ? 'form-field__control--error' : ''}`}
                disabled={isSubmitting}
              >
                <option value="متاح">{t.bookStatus['متاح']}</option>
                <option value="معار">{t.bookStatus['معار']}</option>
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
              className="btn-primary btn-with-icon"
              disabled={isSubmitting}
            >
              <Icon name="save" className="btn-action__icon" />
              <span>
                {isSubmitting
                  ? t.common.saving
                  : isEditMode
                    ? t.books.submitEdit
                    : t.books.submitAdd}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
