import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { apiRequest } from '../services/apiClient.js';
import { usePageMeta } from '../hooks/usePageMeta.js';

export function Withdrawal() {
  const { t } = useTranslation();

  usePageMeta({
    title: `${t('withdrawal.title')} — Mi Caucho`,
    description: t('withdrawal.subtitle'),
  });

  const [orderCode, setOrderCode] = useState('');
  const [email, setEmail] = useState('');
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const codeTrim = orderCode.trim().toUpperCase();
    const emailTrim = email.trim().toLowerCase();

    if (codeTrim.length < 4) {
      setError(t('withdrawal.validation.orderCode'));
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailTrim)) {
      setError(t('withdrawal.validation.email'));
      return;
    }

    setSubmitting(true);
    try {
      const result = await apiRequest('/withdrawal-requests', {
        method: 'POST',
        body: {
          orderCode: codeTrim,
          email: emailTrim,
          ...(reason.trim() ? { reason: reason.trim() } : {}),
        },
      });
      setSubmitted(result);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container py-2" style={{ maxWidth: '680px' }}>
      <nav aria-label="breadcrumb" className="mb-3">
        <ol className="breadcrumb mb-0 text-sm">
          <li className="breadcrumb-item">
            <Link to="/">{t('nav.home')}</Link>
          </li>
          <li className="breadcrumb-item active" aria-current="page">
            {t('withdrawal.title')}
          </li>
        </ol>
      </nav>

      <div className="surface-card p-4 p-md-5">
        <h1 className="h2 mb-2">{t('withdrawal.title')}</h1>
        <p className="text-sm mb-4" style={{ color: 'var(--text-muted)' }}>
          {t('withdrawal.subtitle')}
        </p>

        <div className="alert alert-info text-sm mb-4">
          <i className="bi bi-info-circle me-2" aria-hidden="true" />
          {t('withdrawal.legalNote')}
        </div>

        {submitted ? (
          <div className="alert alert-success mb-0" role="status">
            <h2 className="h5 mb-2">
              <i className="bi bi-check-circle me-2" aria-hidden="true" />
              {t('withdrawal.successTitle')}
            </h2>
            <p className="mb-2">
              {t('withdrawal.successMessage', {
                id: submitted.id,
                orderCode: submitted.orderCode,
              })}
            </p>
            <p className="text-sm mb-3">{t('withdrawal.successEmailHint')}</p>
            <Link to="/" className="btn btn-outline-success btn-sm touch-target">
              {t('notFound.backHome')}
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="d-flex flex-column gap-3">
            {error && (
              <div className="alert alert-danger py-2 mb-0" role="alert">
                {error}
              </div>
            )}

            <div>
              <label htmlFor="withdrawal-order-code" className="form-label">
                {t('withdrawal.orderCodeLabel')} *
              </label>
              <input
                id="withdrawal-order-code"
                type="text"
                className="form-control font-monospace text-uppercase"
                placeholder="MC-XXXXXXXX"
                maxLength={24}
                value={orderCode}
                onChange={(e) => setOrderCode(e.target.value.toUpperCase())}
                required
              />
            </div>

            <div>
              <label htmlFor="withdrawal-email" className="form-label">
                {t('withdrawal.emailLabel')} *
              </label>
              <input
                id="withdrawal-email"
                type="email"
                className="form-control"
                placeholder="tu@email.com"
                maxLength={191}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div>
              <label htmlFor="withdrawal-reason" className="form-label">
                {t('withdrawal.reasonLabel')}
              </label>
              <textarea
                id="withdrawal-reason"
                className="form-control"
                rows={3}
                maxLength={500}
                placeholder={t('withdrawal.reasonPlaceholder')}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
            </div>

            <button
              type="submit"
              className="btn btn-brand-accent touch-target"
              disabled={submitting}
            >
              {submitting ? t('withdrawal.submitting') : t('withdrawal.submit')}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
