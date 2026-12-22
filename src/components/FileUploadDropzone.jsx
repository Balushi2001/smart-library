import { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  getAttachmentFileName,
  isImageAttachment,
  isPdfAttachment,
  resolveMediaUrl,
} from '../utils/bookCovers';
import { FieldError } from './FieldError';
import { Icon } from './Icons';

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIME_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'application/pdf',
]);
const ALLOWED_EXTENSIONS = ['.png', '.jpg', '.jpeg', '.pdf'];

function formatFileSize(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB';
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function validateSelectedFile(file, isEn) {
  if (!file) return '';

  const lowerName = (file.name || '').toLowerCase();
  const hasAllowedExt = ALLOWED_EXTENSIONS.some((ext) =>
    lowerName.endsWith(ext)
  );
  const hasAllowedMime = ALLOWED_MIME_TYPES.has(file.type);

  if (!hasAllowedExt || !hasAllowedMime) {
    return isEn
      ? 'Unsupported file type. Only PNG, JPG, JPEG, and PDF files are allowed.'
      : 'نوع الملف غير مدعوم. يُسمح فقط بملفات PNG وJPG وJPEG وPDF.';
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    return isEn
      ? 'File size exceeds the 5 MB limit.'
      : 'حجم الملف يتجاوز الحد الأقصى المسموح (5 ميجابايت).';
  }

  return '';
}

export function FileUploadDropzone({
  file,
  existingFilePath = '',
  removeExisting = false,
  onFileSelect,
  onRemove,
  externalError = '',
  isUploading = false,
  uploadProgress = null,
  onCancelUpload = null,
  disabled = false,
  isEn = false,
}) {
  const inputId = useId();
  const inputRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);
  const [localError, setLocalError] = useState('');

  const objectPreviewUrl = useMemo(() => {
    if (!file || file.type === 'application/pdf') {
      return '';
    }
    return URL.createObjectURL(file);
  }, [file]);

  useEffect(() => {
    return () => {
      if (objectPreviewUrl) {
        URL.revokeObjectURL(objectPreviewUrl);
      }
    };
  }, [objectPreviewUrl]);

  const activeError = localError || externalError;
  const hasSavedAttachment = Boolean(existingFilePath) && !removeExisting && !file;
  const savedAttachmentUrl = hasSavedAttachment
    ? resolveMediaUrl(existingFilePath)
    : '';
  const savedFileName = hasSavedAttachment
    ? getAttachmentFileName(existingFilePath)
    : '';

  const processCandidateFile = (candidate) => {
    if (!candidate || disabled || isUploading) return;

    const validationErr = validateSelectedFile(candidate, isEn);
    if (validationErr) {
      setLocalError(validationErr);
      return;
    }

    setLocalError('');
    onFileSelect(candidate);
  };

  const handleInputChange = (event) => {
    const candidate = event.target.files?.[0];
    processCandidateFile(candidate);
    event.target.value = '';
  };

  const handleDragOver = (event) => {
    event.preventDefault();
    event.stopPropagation();
    if (!disabled && !isUploading && !isDragging) {
      setIsDragging(true);
    }
  };

  const handleDragLeave = (event) => {
    event.preventDefault();
    event.stopPropagation();
    if (event.currentTarget.contains(event.relatedTarget)) return;
    setIsDragging(false);
  };

  const handleDrop = (event) => {
    event.preventDefault();
    event.stopPropagation();
    setIsDragging(false);
    const droppedFile = event.dataTransfer?.files?.[0];
    processCandidateFile(droppedFile);
  };

  const handleClear = (event) => {
    event.stopPropagation();
    setLocalError('');
    onRemove();
  };

  return (
    <div className="upload-field-group">
      <div
        role="button"
        tabIndex={disabled || isUploading ? -1 : 0}
        aria-disabled={disabled || isUploading}
        aria-labelledby={`${inputId}-label`}
        className={`upload-dropzone ${isDragging ? 'upload-dropzone--active' : ''} ${activeError ? 'upload-dropzone--error' : ''} ${disabled || isUploading ? 'upload-dropzone--disabled' : ''}`}
        onClick={() => {
          if (!disabled && !isUploading) {
            inputRef.current?.click();
          }
        }}
        onKeyDown={(event) => {
          if ((event.key === 'Enter' || event.key === ' ') && !disabled && !isUploading) {
            event.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragEnter={handleDragOver}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        <input
          ref={inputRef}
          id={inputId}
          type="file"
          accept=".png,.jpg,.jpeg,.pdf,image/png,image/jpeg,application/pdf"
          onChange={handleInputChange}
          disabled={disabled || isUploading}
          hidden
        />

        <div className="upload-dropzone__icon-wrap" aria-hidden="true">
          <Icon name="upload" className="upload-dropzone__icon" />
        </div>

        <div className="upload-dropzone__text">
          <span id={`${inputId}-label`} className="upload-dropzone__title">
            {isEn
              ? 'Drag & drop an image or PDF here, or click to browse'
              : 'اسحب وأفلت صورة أو ملف PDF هنا، أو انقر للاختيار'}
          </span>
          <span className="upload-dropzone__hint">
            {isEn
              ? 'Supported: PNG, JPG, JPEG, PDF — Max size 5 MB'
              : 'الأنواع المسموحة: PNG, JPG, JPEG, PDF — بحد أقصى 5 ميجابايت'}
          </span>
        </div>

        {isUploading && (
          <div
            className="upload-progress-panel"
            role="status"
            aria-live="polite"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="upload-progress-panel__top">
              <div className="upload-progress-panel__label">
                <span className="spinner spinner--sm" aria-hidden="true" />
                <span>
                  {isEn
                    ? `Uploading attachment (${uploadProgress ?? 0}%)...`
                    : `جاري رفع الملف إلى الخادم (${uploadProgress ?? 0}%)...`}
                </span>
              </div>
              {onCancelUpload && (
                <button
                  type="button"
                  className="btn-action btn-action--delete upload-cancel-btn"
                  onClick={(event) => {
                    event.stopPropagation();
                    onCancelUpload();
                  }}
                >
                  <Icon name="close" className="btn-action__icon" />
                  <span>{isEn ? 'Cancel Upload' : 'إلغاء الرفع'}</span>
                </button>
              )}
            </div>
            <div
              className="upload-progress-track"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={uploadProgress ?? 0}
            >
              <div
                className="upload-progress-fill"
                style={{ width: `${uploadProgress ?? 0}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {file && (
        <div className="upload-preview-card">
          {file.type === 'application/pdf' ? (
            <div className="upload-preview-card__pdf-badge" aria-hidden="true">
              <Icon name="file-pdf" className="upload-preview-card__pdf-icon" />
              <span>PDF</span>
            </div>
          ) : (
            <img
              src={objectPreviewUrl}
              alt={file.name}
              className="upload-preview-card__thumb"
            />
          )}

          <div className="upload-preview-card__meta">
            <strong className="upload-preview-card__name">{file.name}</strong>
            <span className="upload-preview-card__size">
              {formatFileSize(file.size)} •{' '}
              {file.type === 'application/pdf'
                ? isEn
                  ? 'PDF Document'
                  : 'مستند PDF'
                : isEn
                  ? 'Image Ready'
                  : 'صورة جاهزة للرفع'}
            </span>
          </div>

          <button
            type="button"
            className="btn-action btn-action--delete btn-action--icon-only"
            onClick={handleClear}
            disabled={disabled || isUploading}
            title={isEn ? 'Remove selected file' : 'إزالة الملف المختار'}
            aria-label={isEn ? 'Remove selected file' : 'إزالة الملف المختار'}
          >
            <Icon name="close" className="btn-action__icon" />
          </button>
        </div>
      )}

      {hasSavedAttachment && (
        <div className="upload-preview-card upload-preview-card--saved">
          {isPdfAttachment(existingFilePath) ? (
            <div className="upload-preview-card__pdf-badge" aria-hidden="true">
              <Icon name="file-pdf" className="upload-preview-card__pdf-icon" />
              <span>PDF</span>
            </div>
          ) : isImageAttachment(existingFilePath) ? (
            <img
              src={savedAttachmentUrl}
              alt={savedFileName}
              className="upload-preview-card__thumb"
            />
          ) : (
            <div className="upload-preview-card__pdf-badge" aria-hidden="true">
              <Icon name="paperclip" className="upload-preview-card__pdf-icon" />
            </div>
          )}

          <div className="upload-preview-card__meta">
            <strong className="upload-preview-card__name" dir="ltr">
              {savedFileName}
            </strong>
            <span className="upload-preview-card__size">
              {isEn ? 'Saved attachment on server' : 'مرفق محفوظ على الخادم'}
            </span>
          </div>

          <div className="upload-preview-card__actions">
            <a
              href={savedAttachmentUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-action btn-action--view btn-action--icon-only"
              title={isEn ? 'Open attachment' : 'فتح المرفق'}
              aria-label={isEn ? 'Open attachment' : 'فتح المرفق'}
              onClick={(e) => e.stopPropagation()}
            >
              <Icon name="external-link" className="btn-action__icon" />
            </a>
            <button
              type="button"
              className="btn-action btn-action--delete btn-action--icon-only"
              onClick={handleClear}
              disabled={disabled || isUploading}
              title={isEn ? 'Delete attachment' : 'حذف المرفق'}
              aria-label={isEn ? 'Delete attachment' : 'حذف المرفق'}
            >
              <Icon name="trash" className="btn-action__icon" />
            </button>
          </div>
        </div>
      )}

      <FieldError error={activeError} />
    </div>
  );
}
