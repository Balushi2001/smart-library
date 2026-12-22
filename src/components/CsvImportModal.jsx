import { useEffect, useId, useRef, useState } from 'react';
import { useLanguage } from '../hooks/useLanguage';
import {
  downloadBooksCsvTemplate,
  parseBooksCsvText,
} from '../utils/csvParser';
import { Icon } from './Icons';

export function CsvImportModal({ onClose, onImport }) {
  const { language, t } = useLanguage();
  const isEn = language === 'en';
  const inputId = useId();
  const fileInputRef = useRef(null);

  const [fileName, setFileName] = useState('');
  const [parsedRows, setParsedRows] = useState([]);
  const [parseError, setParseError] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [importReport, setImportReport] = useState(null);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !isSubmitting) {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isSubmitting, onClose]);

  const handleCsvFile = (file) => {
    if (!file || isSubmitting) return;

    if (!file.name.toLowerCase().endsWith('.csv')) {
      setParseError(
        isEn
          ? 'Please select a valid .csv file.'
          : 'يرجى اختيار ملف بصيغة CSV صالحة (.csv).'
      );
      setParsedRows([]);
      setFileName('');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = parseBooksCsvText(reader.result, isEn);
      if (result.error) {
        setParseError(result.error);
        setParsedRows([]);
        setFileName(file.name);
        return;
      }

      setParseError('');
      setFileName(file.name);
      setParsedRows(result.rows);
      setImportReport(null);
    };
    reader.onerror = () => {
      setParseError(
        isEn ? 'Failed to read the CSV file.' : 'تعذر قراءة ملف CSV المختار.'
      );
    };
    reader.readAsText(file, 'utf-8');
  };

  const handleConfirmImport = async () => {
    if (parsedRows.length === 0 || isSubmitting) return;

    setIsSubmitting(true);
    setParseError('');

    try {
      const report = await onImport(parsedRows);
      setImportReport(report);
    } catch (err) {
      setParseError(
        err.message ||
          (isEn
            ? 'Failed to import CSV records.'
            : 'حدث خطأ أثناء استيراد البيانات من CSV.')
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const previewRows = parsedRows.slice(0, 5);

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onClick={() => {
        if (!isSubmitting) onClose();
      }}
    >
      <div
        className="modal modal--wide"
        role="dialog"
        aria-modal="true"
        aria-labelledby="csv-import-modal-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="modal__header">
          <div>
            <h3 id="csv-import-modal-title" className="modal__title">
              {isEn ? 'Bulk Import from CSV' : 'استيراد الكتب جماعياً من CSV'}
            </h3>
            <p className="modal__subtitle">
              {isEn
                ? 'Upload a UTF-8 CSV file, preview the first 5 rows, then confirm import.'
                : 'ارفع ملف CSV، راجع معاينة أول 5 صفوف، ثم أكّد الإرسال للخادم.'}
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

        <div className="modal__body">
          {!importReport && (
            <>
              <div className="import-template-bar">
                <span className="import-template-bar__text">
                  {isEn
                    ? 'Required columns: title, author, category, status'
                    : 'الأعمدة المطلوبة: title, author, category, status'}
                </span>
                <button
                  type="button"
                  className="btn-secondary btn-with-icon"
                  onClick={downloadBooksCsvTemplate}
                  disabled={isSubmitting}
                >
                  <Icon name="download" className="btn-action__icon" />
                  <span>
                    {isEn ? 'Download CSV Template' : 'تنزيل نموذج CSV'}
                  </span>
                </button>
              </div>

              <div
                role="button"
                tabIndex={isSubmitting ? -1 : 0}
                className={`upload-dropzone ${isDragging ? 'upload-dropzone--active' : ''} ${parseError ? 'upload-dropzone--error' : ''}`}
                onClick={() => {
                  if (!isSubmitting) fileInputRef.current?.click();
                }}
                onKeyDown={(e) => {
                  if ((e.key === 'Enter' || e.key === ' ') && !isSubmitting) {
                    e.preventDefault();
                    fileInputRef.current?.click();
                  }
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  if (!isSubmitting) setIsDragging(true);
                }}
                onDragLeave={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  handleCsvFile(e.dataTransfer?.files?.[0]);
                }}
              >
                <input
                  ref={fileInputRef}
                  id={inputId}
                  type="file"
                  accept=".csv,text/csv"
                  onChange={(e) => {
                    handleCsvFile(e.target.files?.[0]);
                    e.target.value = '';
                  }}
                  disabled={isSubmitting}
                  hidden
                />
                <div className="upload-dropzone__icon-wrap" aria-hidden="true">
                  <Icon name="upload" className="upload-dropzone__icon" />
                </div>
                <div className="upload-dropzone__text">
                  <span className="upload-dropzone__title">
                    {fileName
                      ? fileName
                      : isEn
                        ? 'Drag & drop CSV file here or click to select'
                        : 'اسحب وأفلت ملف CSV هنا أو انقر لاختياره'}
                  </span>
                  <span className="upload-dropzone__hint">
                    {parsedRows.length > 0
                      ? isEn
                        ? `${parsedRows.length} rows ready for preview`
                        : `تمت قراءة ${parsedRows.length} صفاً بنجاح`
                      : isEn
                        ? 'Supports UTF-8 CSV exported from Excel or template'
                        : 'يدعم ملفات CSV بترميز UTF-8 من Excel أو النموذج المرفق'}
                  </span>
                </div>
              </div>
            </>
          )}

          {parseError && (
            <div className="form-alert form-alert--with-icon" role="alert">
              <Icon name="alert-triangle" className="btn-action__icon" />
              <span>{parseError}</span>
            </div>
          )}

          {previewRows.length > 0 && !importReport && (
            <div className="import-preview-section">
              <div className="import-preview-note">
                <strong>
                  {isEn
                    ? `Previewing first ${previewRows.length} of ${parsedRows.length} rows`
                    : `معاينة أول ${previewRows.length} صفوف من أصل ${parsedRows.length}`}
                </strong>
              </div>

              <div className="table-wrapper">
                <table className="data-table data-table--compact">
                  <thead>
                    <tr>
                      <th scope="col">#</th>
                      <th scope="col">{t.books.colBook}</th>
                      <th scope="col">{t.books.colAuthor}</th>
                      <th scope="col">{t.books.colCategory}</th>
                      <th scope="col">{t.books.colStatus}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {previewRows.map((row) => (
                      <tr key={row.rowNumber}>
                        <td className="data-table__index">{row.rowNumber}</td>
                        <td className="data-table__book-title">
                          {row.title || '-'}
                        </td>
                        <td>{row.author || '-'}</td>
                        <td>{row.category || '-'}</td>
                        <td>{row.status || 'متاح'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {importReport && (
            <div className="import-report-section">
              <div className="import-report-grid">
                <div className="breakdown-stat">
                  <span className="breakdown-stat__label">
                    {isEn ? 'Inserted Successfully' : 'صفوف أُضيفت بنجاح'}
                  </span>
                  <strong className="breakdown-stat__value breakdown-stat__value--success">
                    {importReport.insertedCount}
                  </strong>
                </div>

                <div className="breakdown-stat">
                  <span className="breakdown-stat__label">
                    {isEn ? 'Skipped Rows' : 'صفوف تم تخطيها'}
                  </span>
                  <strong className="breakdown-stat__value breakdown-stat__value--danger">
                    {importReport.skippedCount}
                  </strong>
                </div>
              </div>

              {importReport.skippedRows?.length > 0 && (
                <div className="import-skipped-section">
                  <h4 className="breakdown-group__title">
                    {isEn
                      ? 'Skip Reasons by Row Number'
                      : 'أسباب التخطي حسب رقم الصف'}
                  </h4>
                  <div className="table-wrapper">
                    <table className="data-table data-table--compact">
                      <thead>
                        <tr>
                          <th scope="col">{isEn ? 'Row #' : 'رقم الصف'}</th>
                          <th scope="col">{t.books.colBook}</th>
                          <th scope="col">{isEn ? 'Reason' : 'سبب التخطي'}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {importReport.skippedRows.map((skip, idx) => (
                          <tr key={`${skip.rowNumber}-${idx}`}>
                            <td className="data-table__index">
                              {skip.rowNumber}
                            </td>
                            <td>{skip.title}</td>
                            <td className="field-error">{skip.reason}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="modal__footer">
            <button
              type="button"
              className="btn-secondary"
              onClick={onClose}
              disabled={isSubmitting}
            >
              {importReport ? t.common.close : t.common.cancel}
            </button>

            {!importReport && (
              <button
                type="button"
                className="btn-primary btn-with-icon"
                onClick={handleConfirmImport}
                disabled={isSubmitting || parsedRows.length === 0}
              >
                <Icon name="upload" className="btn-action__icon" />
                <span>
                  {isSubmitting
                    ? isEn
                      ? 'Importing...'
                      : 'جاري الاستيراد...'
                    : isEn
                      ? 'Confirm & Import'
                      : 'تأكيد الإرسال والاستيراد'}
                </span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
