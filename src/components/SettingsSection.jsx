import { useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import { useLanguage } from '../hooks/useLanguage';
import {
  API_ERROR_CATEGORIES,
  apiClient,
  formatNetworkError,
} from '../services/api';
import { validateSettingsForm } from '../utils/formValidation';
import { FieldError } from './FieldError';
import { Icon } from './Icons';
import { ConfirmModal } from './ConfirmModal';

const TOGGLE_KEYS = [
  'enableDueReminders',
  'allowOverdueBorrowing',
  'maintenanceMode',
];

function SettingsForm({
  settings,
  canEdit,
  onSave,
  onOpenResetConfirm,
  onReload,
  externalMessage,
  onClearExternalMessage,
}) {
  const { language, t } = useLanguage();
  const isEn = language === 'en';
  const [formData, setFormData] = useState(() => ({
    libraryName: settings.libraryName,
    libraryEmail: settings.libraryEmail,
    libraryPhone: settings.libraryPhone,
    defaultLoanDays: String(settings.defaultLoanDays),
    maxBooksPerMember: String(settings.maxBooksPerMember),
    allowOverdueBorrowing: settings.allowOverdueBorrowing,
    enableDueReminders: settings.enableDueReminders,
    maintenanceMode: settings.maintenanceMode,
  }));
  const [isSaving, setIsSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [successMessage, setSuccessMessage] = useState(externalMessage || '');

  const isDirty =
    formData.libraryName.trim() !== settings.libraryName ||
    formData.libraryEmail.trim() !== settings.libraryEmail ||
    formData.libraryPhone.trim() !== settings.libraryPhone ||
    Number(formData.defaultLoanDays) !== settings.defaultLoanDays ||
    Number(formData.maxBooksPerMember) !== settings.maxBooksPerMember ||
    formData.allowOverdueBorrowing !== settings.allowOverdueBorrowing ||
    formData.enableDueReminders !== settings.enableDueReminders ||
    formData.maintenanceMode !== settings.maintenanceMode;

  const updateField = (field, value) => {
    const nextState = { ...formData, [field]: value };
    setFormData(nextState);
    const nextValidation = validateSettingsForm(nextState, isEn);
    setFieldErrors((prev) => ({
      ...prev,
      [field]: nextValidation[field] || '',
    }));
    if (formError) setFormError('');
    if (successMessage) {
      setSuccessMessage('');
      onClearExternalMessage();
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    const validationErrors = validateSettingsForm(formData, isEn);
    if (Object.keys(validationErrors).length > 0) {
      setFieldErrors(validationErrors);
      setFormError(isEn ? 'Please fix the highlighted fields' : 'يرجى تصحيح الأخطاء');
      return;
    }

    const payload = {
      libraryName: formData.libraryName.trim(),
      libraryEmail: formData.libraryEmail.trim(),
      libraryPhone: formData.libraryPhone.trim(),
      defaultLoanDays: Number(formData.defaultLoanDays),
      maxBooksPerMember: Number(formData.maxBooksPerMember),
      allowOverdueBorrowing: formData.allowOverdueBorrowing,
      enableDueReminders: formData.enableDueReminders,
      maintenanceMode: formData.maintenanceMode,
    };

    setIsSaving(true);
    setFormError('');
    setFieldErrors({});
    setSuccessMessage('');

    try {
      await onSave(payload);
      setSuccessMessage(t.settings.savedSuccess);
    } catch (err) {
      if (err.fieldErrors) {
        setFieldErrors(err.fieldErrors);
      }
      setFormError(err.message || t.settings.saveError);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <form className="settings-layout" onSubmit={handleSubmit} noValidate>
      <section className="panel" aria-labelledby="settings-overview-heading">
        <div className="panel__header">
          <div>
            <h2 id="settings-overview-heading" className="panel__title">
              {t.settings.overviewTitle}
            </h2>
            <p className="panel__subtitle">
              {t.settings.overviewSubtitle(settings.updatedAt)}
            </p>
          </div>

          <div className="panel__actions">
            <button
              type="button"
              className="btn-icon-tool"
              onClick={onReload}
              disabled={isSaving}
              data-tooltip={t.common.refresh}
              aria-label={t.common.refresh}
            >
              <Icon name="refresh" className="btn-icon-svg" />
            </button>
            {canEdit && (
              <>
                <button
                  type="button"
                  className="btn-icon-tool"
                  onClick={onOpenResetConfirm}
                  disabled={isSaving}
                  data-tooltip={t.settings.resetDefaults}
                  aria-label={t.settings.resetDefaults}
                >
                  <Icon name="reset" className="btn-icon-svg" />
                </button>
                <button
                  type="submit"
                  className="btn-icon-primary"
                  disabled={isSaving || !isDirty}
                  data-tooltip={
                    isSaving ? t.common.saving : t.settings.saveSettings
                  }
                  aria-label={
                    isSaving ? t.common.saving : t.settings.saveSettings
                  }
                >
                  {isSaving ? (
                    <span className="spinner spinner--sm" aria-hidden="true" />
                  ) : (
                    <Icon name="save" className="btn-icon-svg" />
                  )}
                </button>
              </>
            )}
          </div>
        </div>

        {(formError || successMessage) && (
          <div className="settings-feedback">
            {formError && (
              <div className="form-alert form-alert--with-icon" role="alert">
                <Icon name="alert-triangle" className="btn-action__icon" />
                <span>{formError}</span>
              </div>
            )}
            {successMessage && (
              <div className="form-success form-alert--with-icon" role="status">
                <Icon name="check-circle" className="btn-action__icon" />
                <span>{successMessage}</span>
              </div>
            )}
          </div>
        )}
      </section>

      <div className="settings-cards">
        <section className="panel" aria-labelledby="settings-general-heading">
          <div className="panel__header">
            <div>
              <h3 id="settings-general-heading" className="panel__title">
                {t.settings.generalTitle}
              </h3>
              <p className="panel__subtitle">{t.settings.generalSubtitle}</p>
            </div>
          </div>

          <div className="settings-card-body">
            <div className="form-field">
              <label htmlFor="setting-library-name" className="form-field__label">
                {t.settings.libraryNameLabel}
              </label>
              <input
                id="setting-library-name"
                type="text"
                value={formData.libraryName}
                onChange={(e) => updateField('libraryName', e.target.value)}
                className={`form-field__control ${fieldErrors.libraryName ? 'form-field__control--error' : ''}`}
                disabled={isSaving || !canEdit}
                required
              />
              <FieldError error={fieldErrors.libraryName} />
            </div>

            <div className="form-row">
              <div className="form-field">
                <label
                  htmlFor="setting-library-email"
                  className="form-field__label"
                >
                  {t.settings.libraryEmailLabel}
                </label>
                <input
                  id="setting-library-email"
                  type="email"
                  value={formData.libraryEmail}
                  onChange={(e) => updateField('libraryEmail', e.target.value)}
                  className={`form-field__control ${fieldErrors.libraryEmail ? 'form-field__control--error' : ''}`}
                  dir="ltr"
                  disabled={isSaving || !canEdit}
                  required
                />
                <FieldError error={fieldErrors.libraryEmail} />
              </div>

              <div className="form-field">
                <label
                  htmlFor="setting-library-phone"
                  className="form-field__label"
                >
                  {t.settings.libraryPhoneLabel}
                </label>
                <input
                  id="setting-library-phone"
                  type="tel"
                  value={formData.libraryPhone}
                  onChange={(e) => updateField('libraryPhone', e.target.value)}
                  className={`form-field__control ${fieldErrors.libraryPhone ? 'form-field__control--error' : ''}`}
                  dir="ltr"
                  disabled={isSaving || !canEdit}
                  required
                />
                <FieldError error={fieldErrors.libraryPhone} />
              </div>
            </div>
          </div>
        </section>

        <section className="panel" aria-labelledby="settings-policies-heading">
          <div className="panel__header">
            <div>
              <h3 id="settings-policies-heading" className="panel__title">
                {t.settings.policiesTitle}
              </h3>
              <p className="panel__subtitle">{t.settings.policiesSubtitle}</p>
            </div>
          </div>

          <div className="settings-card-body">
            <div className="form-row">
              <div className="form-field">
                <label
                  htmlFor="setting-loan-days"
                  className="form-field__label"
                >
                  {t.settings.loanDaysLabel}
                </label>
                <input
                  id="setting-loan-days"
                  type="number"
                  min={1}
                  max={90}
                  value={formData.defaultLoanDays}
                  onChange={(e) =>
                    updateField('defaultLoanDays', e.target.value)
                  }
                  className={`form-field__control ${fieldErrors.defaultLoanDays ? 'form-field__control--error' : ''}`}
                  disabled={isSaving || !canEdit}
                  required
                />
                <FieldError error={fieldErrors.defaultLoanDays} />
                <span className="form-field__hint">
                  {t.settings.loanDaysHint}
                </span>
              </div>

              <div className="form-field">
                <label
                  htmlFor="setting-max-books"
                  className="form-field__label"
                >
                  {t.settings.maxBooksLabel}
                </label>
                <input
                  id="setting-max-books"
                  type="number"
                  min={1}
                  max={20}
                  value={formData.maxBooksPerMember}
                  onChange={(e) =>
                    updateField('maxBooksPerMember', e.target.value)
                  }
                  className={`form-field__control ${fieldErrors.maxBooksPerMember ? 'form-field__control--error' : ''}`}
                  disabled={isSaving || !canEdit}
                  required
                />
                <FieldError error={fieldErrors.maxBooksPerMember} />
                <span className="form-field__hint">
                  {t.settings.maxBooksHint}
                </span>
              </div>
            </div>
          </div>
        </section>
      </div>

      <section className="panel" aria-labelledby="settings-toggles-heading">
        <div className="panel__header">
          <div>
            <h3 id="settings-toggles-heading" className="panel__title">
              {t.settings.togglesTitle}
            </h3>
            <p className="panel__subtitle">{t.settings.togglesSubtitle}</p>
          </div>
        </div>

        <div className="toggle-list">
          {TOGGLE_KEYS.map((key) => {
            const meta = t.settings.toggleFields[key];
            return (
              <label key={key} className="toggle-item">
                <div className="toggle-item__info">
                  <span className="toggle-item__title">{meta.title}</span>
                  <span className="toggle-item__desc">{meta.description}</span>
                </div>
                <span className="switch">
                  <input
                    type="checkbox"
                    checked={formData[key]}
                    onChange={(e) => updateField(key, e.target.checked)}
                    disabled={isSaving || !canEdit}
                    className="switch__input"
                  />
                  <span className="switch__track" aria-hidden="true" />
                </span>
              </label>
            );
          })}
        </div>
      </section>
    </form>
  );
}

function extractDownloadFilename(contentDisposition) {
  if (typeof contentDisposition === 'string') {
    const utfMatch = contentDisposition.match(/filename\*=UTF-8''([^;]+)/i);
    if (utfMatch?.[1]) {
      try {
        return decodeURIComponent(utfMatch[1].trim());
      } catch {
        // fallback below
      }
    }
    const asciiMatch = contentDisposition.match(/filename="?([^";]+)"?/i);
    if (asciiMatch?.[1]) {
      return asciiMatch[1].trim();
    }
  }
  const now = new Date();
  const dateStamp = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  return `backup-${dateStamp}.sqlite`;
}

function DatabaseBackupCard({ onBackupDownloaded }) {
  const { t } = useLanguage();
  const [isDownloading, setIsDownloading] = useState(false);
  const [backupError, setBackupError] = useState('');
  const [backupSuccess, setBackupSuccess] = useState('');

  const handleDownloadBackup = async () => {
    setIsDownloading(true);
    setBackupError('');
    setBackupSuccess('');

    try {
      const { blob, headers } = await apiClient.get('/api/backup/download', {
        responseType: 'blob',
        timeoutMs: 60000,
        requestKey: 'backup:download',
        fallbackErrorMessage: t.settings.backupError,
        fallbackCategory: API_ERROR_CATEGORIES.FILES_ROUTES,
      });
      const filename = extractDownloadFilename(
        headers.get('Content-Disposition')
      );

      const objectUrl = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = objectUrl;
      anchor.download = filename;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(objectUrl);

      setBackupSuccess(t.settings.backupSuccess(filename));
      onBackupDownloaded?.();
    } catch (err) {
      setBackupError(formatNetworkError(err, t.settings.backupError));
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <section className="panel" aria-labelledby="settings-backup-heading">
      <div className="panel__header">
        <div>
          <h3 id="settings-backup-heading" className="panel__title">
            {t.settings.backupTitle}
          </h3>
          <p className="panel__subtitle">{t.settings.backupSubtitle}</p>
        </div>

        <div className="panel__actions">
          <span className="status-badge status-badge--borrowed">
            <Icon name="shield" className="chip-icon" />
            <span>super_admin</span>
          </span>
        </div>
      </div>

      <div className="settings-backup-body">
        <div className="settings-backup-meta">
          <p className="settings-backup-desc">{t.settings.backupDescription}</p>
          <button
            type="button"
            className="btn-primary btn-with-icon"
            onClick={handleDownloadBackup}
            disabled={isDownloading}
          >
            {isDownloading ? (
              <span className="spinner spinner--sm" aria-hidden="true" />
            ) : (
              <Icon name="download" className="btn-action__icon" />
            )}
            <span>
              {isDownloading
                ? t.settings.backupDownloading
                : t.settings.backupButton}
            </span>
          </button>
        </div>

        {backupError && (
          <div className="form-alert form-alert--with-icon" role="alert">
            <Icon name="alert-triangle" className="btn-action__icon" />
            <span>{backupError}</span>
          </div>
        )}

        {backupSuccess && (
          <div className="form-success form-alert--with-icon" role="status">
            <Icon name="check-circle" className="btn-action__icon" />
            <span>{backupSuccess}</span>
          </div>
        )}
      </div>
    </section>
  );
}

export function SettingsSection({
  settings,
  isLoading,
  error,
  onReload,
  onSave,
  onReset,
  onBackupDownloaded,
}) {
  const { user, hasPermission } = useAuth();
  const { t } = useLanguage();
  const canEdit = hasPermission('can_edit');
  const isSuperAdmin = user?.role === 'super_admin';
  const [isResetModalOpen, setIsResetModalOpen] = useState(false);
  const [resetBanner, setResetBanner] = useState('');

  if (isLoading) {
    return (
      <section className="panel" aria-label={t.settings.sectionAria}>
        <div className="panel-state" role="status" aria-live="polite">
          <span className="spinner" aria-hidden="true" />
          <p className="panel-state__title">{t.settings.loadingTitle}</p>
          <p className="panel-state__desc">{t.settings.loadingDesc}</p>
        </div>
      </section>
    );
  }

  if (error || !settings) {
    return (
      <section className="panel" aria-label={t.settings.sectionAria}>
        <div className="panel-state panel-state--error" role="alert">
          <p className="panel-state__title">{t.settings.errorTitle}</p>
          <p className="panel-state__desc">
            {error || t.settings.errorFallback}
          </p>
          <button
            type="button"
            className="btn-primary btn-with-icon"
            onClick={onReload}
          >
            <Icon name="refresh" className="btn-action__icon" />
            <span>{t.common.retry}</span>
          </button>
        </div>
      </section>
    );
  }

  return (
    <div className="settings-layout">
      <SettingsForm
        key={`${settings.updatedAt}-${settings.libraryName}-${settings.defaultLoanDays}-${settings.maxBooksPerMember}-${settings.maintenanceMode}`}
        settings={settings}
        canEdit={canEdit}
        onSave={onSave}
        onOpenResetConfirm={() => setIsResetModalOpen(true)}
        onReload={onReload}
        externalMessage={resetBanner}
        onClearExternalMessage={() => setResetBanner('')}
      />

      {isSuperAdmin && (
        <DatabaseBackupCard onBackupDownloaded={onBackupDownloaded} />
      )}

      {isResetModalOpen && canEdit && (
        <ConfirmModal
          title={t.settings.resetModalTitle}
          subtitle={t.settings.resetModalSubtitle}
          message={t.settings.resetModalMessage}
          confirmLabel={t.settings.resetModalConfirm}
          loadingLabel={t.settings.resetModalLoading}
          onClose={() => setIsResetModalOpen(false)}
          onConfirm={async () => {
            await onReset();
            setResetBanner(t.settings.resetSuccess);
          }}
        />
      )}
    </div>
  );
}
