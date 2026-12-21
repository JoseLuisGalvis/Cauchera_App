import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { BrandLogo } from '../../components/BrandLogo.jsx';
import { ApiError } from '../../services/apiClient.js';
import { adminApi } from '../../services/admin.api.js';

export default function AdminLogin() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const validateField = (name, value) => {
    if (name === 'email') {
      return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim()) ? '' : t('admin.login.invalidEmail');
    }
    if (name === 'password') {
      return value.length > 0 ? '' : t('admin.login.requiredPassword');
    }
    return '';
  };

  const handleBlur = (e) => {
    const { name, value } = e.target;
    setFieldErrors((prev) => ({ ...prev, [name]: validateField(name, value) }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errors = {
      email: validateField('email', email),
      password: validateField('password', password),
    };
    setFieldErrors(errors);
    if (errors.email || errors.password) return;

    setSubmitting(true);
    setSubmitError('');
    try {
      await adminApi.login({ email: email.trim(), password });
      navigate('/admin', { replace: true });
    } catch (error) {
      if (error instanceof ApiError) {
        if (error.status === 423) setSubmitError(t('admin.login.locked'));
        else if (error.status === 429) setSubmitError(t('admin.login.rateLimited'));
        else setSubmitError(t('admin.login.invalidCredentials'));
      } else {
        setSubmitError(t('admin.login.invalidCredentials'));
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-vh-100 d-flex align-items-center justify-content-center p-3">
      <div className="surface-card p-4 p-md-5 w-100" style={{ maxWidth: '420px' }}>
        <div className="mb-4 text-center">
          <Link to="/" className="text-decoration-none d-inline-block mb-3">
            <BrandLogo height={34} />
          </Link>
          <h1 className="h4 mb-1">{t('admin.login.title')}</h1>
          <p className="text-sm mb-0" style={{ color: 'var(--text-muted)' }}>
            {t('admin.login.subtitle')}
          </p>
        </div>

        {submitError && (
          <div className="alert alert-danger" role="alert">
            {submitError}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          <div className="mb-3">
            <label htmlFor="admin-email" className="form-label">
              {t('admin.login.email')}
            </label>
            <input
              id="admin-email"
              name="email"
              type="email"
              autoComplete="username"
              className={`form-control ${fieldErrors.email ? 'is-invalid' : ''}`}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onBlur={handleBlur}
              required
            />
            {fieldErrors.email && <div className="invalid-feedback">{fieldErrors.email}</div>}
          </div>

          <div className="mb-4">
            <label htmlFor="admin-password" className="form-label">
              {t('admin.login.password')}
            </label>
            <input
              id="admin-password"
              name="password"
              type="password"
              autoComplete="current-password"
              className={`form-control ${fieldErrors.password ? 'is-invalid' : ''}`}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onBlur={handleBlur}
              required
            />
            {fieldErrors.password && <div className="invalid-feedback">{fieldErrors.password}</div>}
          </div>

          <button type="submit" className="btn btn-brand-accent w-100 mb-3" disabled={submitting}>
            {submitting && (
              <span className="spinner-border spinner-border-sm me-2" aria-hidden="true" />
            )}
            {submitting ? t('admin.login.submitting') : t('admin.login.submit')}
          </button>

          <div className="text-center">
            <Link to="/" className="text-sm text-decoration-none">
              <i className="bi bi-arrow-left me-1" aria-hidden="true" />
              {t('common.backToStore')}
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}
