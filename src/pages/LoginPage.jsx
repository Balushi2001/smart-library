import { useState } from 'react';
import { Icon } from '../components/Icons';
import { LanguageToggle } from '../components/LanguageToggle';
import { useAuth } from '../hooks/useAuth';
import { useTheme } from '../hooks/useTheme';
import { useLanguage } from '../hooks/useLanguage';

export function LoginPage() {
  const { login, sessionMessage, clearSessionMessage } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const { dir, language, t } = useLanguage();
  const isEn = language === 'en';
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const visibleAlert = errorMessage || sessionMessage;

  const handleSubmit = async (event) => {
    event.preventDefault();

    const cleanUsername = username.trim();
    if (!cleanUsername || !password) {
      clearSessionMessage();
      setErrorMessage(t.login.missingCreds);
      return;
    }

    setIsSubmitting(true);
    setErrorMessage('');
    clearSessionMessage();

    try {
      await login(cleanUsername, password);
    } catch (err) {
      setErrorMessage(err.message || t.login.errorFallback);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="login-page" dir={dir}>
      <div className="login-shape login-shape--1" aria-hidden="true" />
      <div className="login-shape login-shape--2" aria-hidden="true" />
      <div className="login-shape login-shape--3" aria-hidden="true" />
      <div className="login-shape login-shape--hex" aria-hidden="true" />
      <div className="login-shape login-shape--ring" aria-hidden="true" />
      <div className="login-shape login-shape--grid" aria-hidden="true" />

      <div className="login-top-controls">
        <LanguageToggle />
        <button
          type="button"
          className="theme-toggle-btn"
          onClick={toggleTheme}
          title={isDark ? t.common.themeToLight : t.common.themeToDark}
          aria-label={isDark ? t.common.themeToLight : t.common.themeToDark}
          aria-pressed={isDark}
        >
          <Icon
            name={isDark ? 'sun' : 'moon'}
            className="theme-toggle-btn__icon"
          />
          <span>
            {isDark ? t.common.themeLongLight : t.common.themeLongDark}
          </span>
        </button>
      </div>

      <div className="login-split">
        <aside className="login-showcase" aria-hidden="true">
          <div className="login-showcase__glow" />
          <div className="login-showcase__badge">
            <Icon name="sparkles" className="chip-icon" />
            <span>{isEn ? 'Smart Library Suite' : 'منصة المكتبة الذكية المتكاملة'}</span>
          </div>

          <div className="login-showcase__stage">
            <div className="login-showcase__ring" />
            <div className="login-showcase__pedestal">
              <Icon name="library" />
            </div>
          </div>

          <h2 className="login-showcase__title">
            {isEn
              ? 'Modern Knowledge & Lending Hub'
              : 'إدارة ذكية وعصرية للفهرس والإعارات'}
          </h2>
          <p className="login-showcase__desc">
            {isEn
              ? 'Manage books, attachments, live notifications, audit logs, and analytics from one unified workspace.'
              : 'تحكم كامل بالكتب والمرفقات والتقارير وسجل التدقيق والإشعارات الفورية من واجهة واحدة سريعة.'}
          </p>

          <div className="login-showcase__pillars">
            <span className="login-showcase__pillar">
              <Icon name="books" className="chip-icon" />
              <span>{isEn ? 'Visual Book Shelf' : 'مكتبة بطاقات تفاعلية'}</span>
            </span>
            <span className="login-showcase__pillar">
              <Icon name="reports" className="chip-icon" />
              <span>{isEn ? 'Analytics & PDF' : 'تقارير ورسوم بيانية'}</span>
            </span>
            <span className="login-showcase__pillar">
              <Icon name="shield" className="chip-icon" />
              <span>{isEn ? 'Role Security' : 'صلاحيات وأمان'}</span>
            </span>
          </div>
        </aside>

        <div className="login-card">
        <div className="login-card__header">
          <div className="login-card__logo-stage" aria-hidden="true">
            <div className="login-card__logo">
              <Icon name="library" />
            </div>
            <div className="login-card__logo-badge">
              <Icon name="shield" />
            </div>
          </div>
          <div className="login-card__badge">
            <Icon name="lock" className="chip-icon" />
            <span>{t.login.badge}</span>
          </div>
          <h1 className="login-card__title">{t.login.title}</h1>
          <p className="login-card__subtitle">{t.login.subtitle}</p>
        </div>

        <form className="login-form" onSubmit={handleSubmit} noValidate>
          {visibleAlert && (
            <div className="login-alert" role="alert">
              <Icon name="alert-triangle" className="btn-action__icon" />
              <span>{visibleAlert}</span>
            </div>
          )}

          <div className="form-field">
            <label htmlFor="login-username" className="form-field__label">
              {t.login.usernameLabel}
            </label>
            <input
              id="login-username"
              type="text"
              value={username}
              onChange={(event) => {
                setUsername(event.target.value);
                if (errorMessage) setErrorMessage('');
                if (sessionMessage) clearSessionMessage();
              }}
              placeholder={t.login.usernamePlaceholder}
              className="form-field__control"
              autoComplete="username"
              dir="ltr"
              disabled={isSubmitting}
              autoFocus
              required
            />
          </div>

          <div className="form-field">
            <label htmlFor="login-password" className="form-field__label">
              {t.login.passwordLabel}
            </label>
            <div className="password-field">
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(event) => {
                  setPassword(event.target.value);
                  if (errorMessage) setErrorMessage('');
                  if (sessionMessage) clearSessionMessage();
                }}
                placeholder={t.login.passwordPlaceholder}
                className="form-field__control password-field__input"
                autoComplete="current-password"
                dir="ltr"
                disabled={isSubmitting}
                required
              />
              <button
                type="button"
                className="password-field__toggle"
                onClick={() => setShowPassword((prev) => !prev)}
                disabled={isSubmitting}
                aria-label={
                  showPassword ? t.login.hidePassword : t.login.showPassword
                }
              >
                <Icon name={showPassword ? 'eye-off' : 'eye'} />
              </button>
            </div>
          </div>

          <button
            type="submit"
            className="btn-primary login-submit"
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <>
                <span className="spinner spinner--sm" aria-hidden="true" />
                <span>{t.login.submitting}</span>
              </>
            ) : (
              <>
                <Icon name="login" className="btn-action__icon" />
                <span>{t.login.submit}</span>
              </>
            )}
          </button>
        </form>

        <p className="login-card__footer">{t.login.footer}</p>
        </div>
      </div>
    </div>
  );
}
