import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { useLanguage } from '../hooks/useLanguage';
import { Icon } from './Icons';

export function QrLabelModal({
  book,
  libraryName = 'المكتبة الذكية',
  onClose,
}) {
  const { language, t } = useLanguage();
  const isEn = language === 'en';
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [qrError, setQrError] = useState('');

  const referenceCode = book ? `BK-${String(book.id).padStart(4, '0')}` : '';
  const qrPayload = book
    ? `${window.location.origin}/?bookId=${book.id}&ref=${referenceCode}`
    : '';

  useEffect(() => {
    if (!qrPayload) return undefined;

    let cancelled = false;
    QRCode.toDataURL(qrPayload, {
      width: 360,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#0f172a',
        light: '#ffffff',
      },
    })
      .then((url) => {
        if (!cancelled) {
          setQrDataUrl(url);
          setQrError('');
        }
      })
      .catch(() => {
        if (!cancelled) {
          setQrError(
            isEn ? 'Could not generate QR code.' : 'تعذر توليد رمز QR.'
          );
        }
      });

    return () => {
      cancelled = true;
    };
  }, [qrPayload, isEn]);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    const handleAfterPrint = () => {
      document.body.classList.remove('qr-print-active');
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('afterprint', handleAfterPrint);

    return () => {
      document.body.classList.remove('qr-print-active');
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('afterprint', handleAfterPrint);
    };
  }, [onClose]);

  if (!book) return null;

  const handleDownloadPng = () => {
    if (!qrDataUrl) return;
    const link = document.createElement('a');
    link.href = qrDataUrl;
    link.download = `smart-library-qr-${referenceCode}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handlePrintLabel = () => {
    document.body.classList.add('qr-print-active');
    window.print();
    // ضمان إزالة الفئة في حال إغلاق معاينة الطباعة بدون حدث afterprint في بعض المتصفحات
    setTimeout(() => {
      document.body.classList.remove('qr-print-active');
    }, 500);
  };

  return (
    <div
      className="modal-backdrop qr-modal-portal"
      role="presentation"
      onClick={onClose}
    >
      <div
        className="modal modal--compact qr-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="qr-modal-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="modal__header no-print">
          <div>
            <h3 id="qr-modal-title" className="modal__title">
              {isEn ? 'Book QR Code Label' : 'بطاقة ورمز QR للسجل'}
            </h3>
            <p className="modal__subtitle">
              {isEn
                ? 'Ready to download as PNG or print as a compact shelf sticker'
                : 'جاهزة للتحميل كصورة PNG أو الطباعة كملصق تعريفي للكتاب'}
            </p>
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

        <div className="modal__body">
          <div className="qr-sticker-card" id="qr-sticker-printable">
            <div className="qr-sticker-card__header">
              <div className="qr-sticker-card__brand">
                <span className="qr-sticker-card__brand-dot" aria-hidden="true" />
                <strong>{libraryName}</strong>
              </div>
              <span className="qr-sticker-card__ref" dir="ltr">
                {referenceCode}
              </span>
            </div>

            <div className="qr-sticker-card__content">
              <div className="qr-sticker-card__info">
                <h4 className="qr-sticker-card__title">{book.title}</h4>
                <p className="qr-sticker-card__meta">
                  {book.author} • {book.category}
                </p>
                <span className="qr-sticker-card__id">
                  {isEn ? `Record #${book.id}` : `الرقم المرجعي: #${book.id}`}
                </span>
              </div>

              <div className="qr-sticker-card__code-box">
                {qrError ? (
                  <span className="field-error">{qrError}</span>
                ) : qrDataUrl ? (
                  <img
                    src={qrDataUrl}
                    alt={`QR ${referenceCode}`}
                    className="qr-sticker-card__img"
                  />
                ) : (
                  <span className="spinner spinner--sm" aria-hidden="true" />
                )}
              </div>
            </div>
          </div>

          <div className="modal__footer qr-modal__footer no-print">
            <button
              type="button"
              className="btn-secondary btn-with-icon"
              onClick={handleDownloadPng}
              disabled={!qrDataUrl}
            >
              <Icon name="download" className="btn-action__icon" />
              <span>
                {isEn ? 'Download PNG' : 'تحميل الرمز كصورة PNG'}
              </span>
            </button>

            <button
              type="button"
              className="btn-primary btn-with-icon"
              onClick={handlePrintLabel}
              disabled={!qrDataUrl}
            >
              <Icon name="printer" className="btn-action__icon" />
              <span>{isEn ? 'Print Label' : 'طباعة البطاقة'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
