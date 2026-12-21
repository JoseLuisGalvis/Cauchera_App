import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useCart } from '../hooks/useCart.js';
import { usePublicSettings } from '../hooks/usePublicSettings.js';
import { usePageMeta } from '../hooks/usePageMeta.js';
import { useToast } from '../context/ToastContext.jsx';
import { ApiError } from '../services/apiClient.js';
import { checkoutApi } from '../services/checkout.api.js';
import { formatPrice } from '../utils/formatPrice.js';
import { formatTireSize } from '../utils/formatTireSize.js';

function createIdempotencyKey() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `chk-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

export function Checkout() {
  const { t, i18n } = useTranslation();
  const { items, subtotal, hasUnavailableItems, revalidateCart, clearCart } = useCart();
  const settings = usePublicSettings();
  const { notifyError } = useToast();

  const lang = (i18n.resolvedLanguage || i18n.language || 'es').slice(0, 2);

  usePageMeta({
    title: `${t('checkout.title')} — Mi Caucho`,
    description: t('checkout.subtitle'),
  });

  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    dni: '',
    acceptedTerms: false,
    acceptedPrivacy: false,
  });
  const [errors, setErrors] = useState({});
  const [conflictDetails, setConflictDetails] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // Keeps the same Idempotency-Key across accidental double-clicks for the same cart/form attempt
  const idempotencyKeyRef = useRef(createIdempotencyKey());

  useEffect(() => {
    revalidateCart();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const validateField = (name, value) => {
    const trimmed = typeof value === 'string' ? value.trim() : value;
    switch (name) {
      case 'firstName':
      case 'lastName':
        return trimmed.length >= 2 ? '' : t('checkout.validation.minChars');
      case 'email':
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)
          ? ''
          : t('checkout.validation.invalidEmail');
      case 'phone':
        return trimmed.length >= 6 ? '' : t('checkout.validation.invalidPhone');
      case 'dni':
        return /^[0-9]{6,12}$/.test(trimmed) ? '' : t('checkout.validation.invalidDni');
      case 'acceptedTerms':
        return value ? '' : t('checkout.validation.acceptTerms');
      case 'acceptedPrivacy':
        return value ? '' : t('checkout.validation.acceptPrivacy');
      default:
        return '';
    }
  };

  const handleChange = (e) => {
    const { name, type, checked, value } = e.target;
    const nextVal = type === 'checkbox' ? checked : value;
    setForm((prev) => ({ ...prev, [name]: nextVal }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: validateField(name, nextVal) }));
    }
  };

  const handleBlur = (e) => {
    const { name, type, checked, value } = e.target;
    setErrors((prev) => ({
      ...prev,
      [name]: validateField(name, type === 'checkbox' ? checked : value),
    }));
  };

  const validateAll = () => {
    const nextErrors = {};
    for (const key of Object.keys(form)) {
      const err = validateField(key, form[key]);
      if (err) nextErrors[key] = err;
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting || items.length === 0 || hasUnavailableItems) return;
    if (!validateAll()) return;

    setSubmitting(true);
    setConflictDetails(null);

    try {
      const payload = {
        locale: lang === 'en' ? 'en' : 'es',
        acceptedTerms: true,
        acceptedPrivacy: true,
        customer: {
          firstName: form.firstName.trim(),
          lastName: form.lastName.trim(),
          email: form.email.trim(),
          phone: form.phone.trim(),
          dni: form.dni.trim(),
        },
        items: items.map((item) => ({
          productId: item.productId,
          quantity: item.quantity,
          expectedUnitPrice: Number(item.unitPrice),
        })),
      };

      const res = await checkoutApi.submitCheckout(payload, idempotencyKeyRef.current);
      clearCart();
      window.location.assign(res.initPoint);
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        // RN-03: keep cart intact, refresh live values, regenerate key for next valid attempt
        idempotencyKeyRef.current = createIdempotencyKey();
        setConflictDetails(error.details || []);
        await revalidateCart();
      } else {
        notifyError(error.message);
      }
      setSubmitting(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="container py-5 text-center">
        <div className="surface-card p-5 mx-auto" style={{ maxWidth: '520px' }}>
          <i className="bi bi-cart-x fs-1 opacity-50 d-block mb-2" aria-hidden="true" />
          <h1 className="h4 mb-2">{t('cart.empty')}</h1>
          <Link to="/productos" className="btn btn-brand-accent mt-2 px-4">
            {t('home.ctaProducts')}
          </Link>
        </div>
      </div>
    );
  }

  const pickupHours =
    lang === 'en'
      ? settings?.pickupHoursEn || 'Monday to Friday 8 AM–7 PM · Saturdays 8 AM–1 PM (demo)'
      : settings?.pickupHoursEs || 'Lunes a viernes 8 a 19 h · Sábados 8 a 13 h (demo)';
  const address = settings?.address || 'Av. Parche y calle Repuesto 1200, CABA';
  const mapsUrl = settings?.mapsUrl || 'https://maps.google.com/?q=Ciudad+Autonoma+de+Buenos+Aires';

  return (
    <div className="container">
      <div className="mb-4">
        <h1 className="h2 mb-1">{t('checkout.title')}</h1>
        <p className="text-sm mb-0" style={{ color: 'var(--text-muted)' }}>
          {t('checkout.subtitle')}
        </p>
      </div>

      {conflictDetails && (
        <div className="alert alert-warning mb-4" role="alert">
          <h2 className="h6 fw-bold mb-1">
            <i className="bi bi-exclamation-triangle-fill me-2" aria-hidden="true" />
            {t('checkout.conflictTitle')}
          </h2>
          <p className="text-sm mb-2">{t('checkout.conflictSubtitle')}</p>
          <Link to="/carrito" className="btn btn-sm btn-outline-dark">
            {t('cart.viewFullCart')}
          </Link>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate>
        <div className="row g-4">
          <div className="col-12 col-lg-7 d-flex flex-column gap-4">
            {/* Step 1: Customer details */}
            <section className="surface-card p-4">
              <h2 className="h5 mb-3">1. {t('checkout.customerTitle')}</h2>
              <div className="row g-3">
                <div className="col-12 col-sm-6">
                  <label htmlFor="chk-firstName" className="form-label">
                    {t('checkout.fields.firstName')} *
                  </label>
                  <input
                    id="chk-firstName"
                    name="firstName"
                    type="text"
                    autoComplete="given-name"
                    className={`form-control ${errors.firstName ? 'is-invalid' : ''}`}
                    value={form.firstName}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    required
                  />
                  {errors.firstName && <div className="invalid-feedback">{errors.firstName}</div>}
                </div>

                <div className="col-12 col-sm-6">
                  <label htmlFor="chk-lastName" className="form-label">
                    {t('checkout.fields.lastName')} *
                  </label>
                  <input
                    id="chk-lastName"
                    name="lastName"
                    type="text"
                    autoComplete="family-name"
                    className={`form-control ${errors.lastName ? 'is-invalid' : ''}`}
                    value={form.lastName}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    required
                  />
                  {errors.lastName && <div className="invalid-feedback">{errors.lastName}</div>}
                </div>

                <div className="col-12">
                  <label htmlFor="chk-email" className="form-label">
                    {t('checkout.fields.email')} *
                  </label>
                  <input
                    id="chk-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    className={`form-control ${errors.email ? 'is-invalid' : ''}`}
                    value={form.email}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    required
                  />
                  {errors.email && <div className="invalid-feedback">{errors.email}</div>}
                </div>

                <div className="col-12 col-sm-6">
                  <label htmlFor="chk-phone" className="form-label">
                    {t('checkout.fields.phone')} *
                  </label>
                  <input
                    id="chk-phone"
                    name="phone"
                    type="tel"
                    autoComplete="tel"
                    className={`form-control ${errors.phone ? 'is-invalid' : ''}`}
                    value={form.phone}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    required
                  />
                  {errors.phone && <div className="invalid-feedback">{errors.phone}</div>}
                </div>

                <div className="col-12 col-sm-6">
                  <label htmlFor="chk-dni" className="form-label">
                    {t('checkout.fields.dni')} *
                  </label>
                  <input
                    id="chk-dni"
                    name="dni"
                    type="text"
                    inputMode="numeric"
                    autoComplete="off"
                    className={`form-control ${errors.dni ? 'is-invalid' : ''}`}
                    value={form.dni}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    required
                  />
                  {errors.dni && <div className="invalid-feedback">{errors.dni}</div>}
                </div>
              </div>
            </section>

            {/* Step 2: Store Pickup */}
            <section className="surface-card p-4">
              <h2 className="h5 mb-3">2. {t('checkout.pickupTitle')}</h2>
              <p className="mb-2 fw-semibold">
                <i className="bi bi-geo-alt-fill me-2 text-warning" aria-hidden="true" />
                {address}
              </p>
              <p className="text-sm mb-3" style={{ color: 'var(--text-muted)' }}>
                <i className="bi bi-clock me-2" aria-hidden="true" />
                {pickupHours}
              </p>

              <a
                href={mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="d-block border rounded-3 p-3 text-decoration-none mb-3"
                style={{ backgroundColor: 'var(--surface-alt)' }}
              >
                <div className="d-flex align-items-center justify-content-between gap-2">
                  <div>
                    <div className="fw-semibold">{t('checkout.openInMaps')}</div>
                    <div className="text-sm" style={{ color: 'var(--text-muted)' }}>
                      {address}
                    </div>
                  </div>
                  <i className="bi bi-map fs-3 text-primary" aria-hidden="true" />
                </div>
              </a>

              <div className="alert alert-info py-2 mb-0 text-sm">
                <i className="bi bi-info-circle me-2" aria-hidden="true" />
                {t('checkout.pickupDeadlineNotice')}
              </div>
            </section>
          </div>

          {/* Step 3: Sticky Desktop Summary */}
          <div className="col-12 col-lg-5">
            <aside className="surface-card p-4 sticky-top" style={{ top: '112px' }}>
              <h2 className="h5 mb-3">3. {t('checkout.summaryTitle')}</h2>

              <ul className="list-unstyled d-flex flex-column gap-2 pb-3 mb-3 border-bottom">
                {items.map((item) => (
                  <li key={item.productId} className="d-flex justify-content-between gap-2 text-sm">
                    <div>
                      <span className="fw-semibold">
                        {item.quantity}x{' '}
                        {item.product
                          ? `${item.product.brand} ${item.product.model}`
                          : `#${item.productId}`}
                      </span>
                      {item.product && (
                        <div style={{ color: 'var(--text-muted)' }}>
                          {formatTireSize(item.product)}
                        </div>
                      )}
                    </div>
                    <span className="fw-semibold text-nowrap">{formatPrice(item.lineTotal)}</span>
                  </li>
                ))}
              </ul>

              <div className="d-flex justify-content-between align-items-center mb-3">
                <span className="fw-bold">{t('cart.totalLabel')}</span>
                <span className="fs-4 price-value">{formatPrice(subtotal)}</span>
              </div>

              <p className="text-sm mb-3" style={{ color: 'var(--text-muted)' }}>
                <i className="bi bi-credit-card me-1" aria-hidden="true" />
                {t('checkout.electronicOnlyNote')}
              </p>

              <div className="form-check mb-2">
                <input
                  id="chk-terms"
                  name="acceptedTerms"
                  type="checkbox"
                  className={`form-check-input ${errors.acceptedTerms ? 'is-invalid' : ''}`}
                  checked={form.acceptedTerms}
                  onChange={handleChange}
                  onBlur={handleBlur}
                />
                <label htmlFor="chk-terms" className="form-check-label text-sm">
                  {t('checkout.acceptTermsPrefix')}{' '}
                  <Link to="/terminos" target="_blank">
                    {t('footer.terms')}
                  </Link>
                </label>
                {errors.acceptedTerms && (
                  <div className="invalid-feedback d-block">{errors.acceptedTerms}</div>
                )}
              </div>

              <div className="form-check mb-4">
                <input
                  id="chk-privacy"
                  name="acceptedPrivacy"
                  type="checkbox"
                  className={`form-check-input ${errors.acceptedPrivacy ? 'is-invalid' : ''}`}
                  checked={form.acceptedPrivacy}
                  onChange={handleChange}
                  onBlur={handleBlur}
                />
                <label htmlFor="chk-privacy" className="form-check-label text-sm">
                  {t('checkout.acceptPrivacyPrefix')}{' '}
                  <Link to="/privacidad" target="_blank">
                    {t('footer.privacy')}
                  </Link>
                </label>
                {errors.acceptedPrivacy && (
                  <div className="invalid-feedback d-block">{errors.acceptedPrivacy}</div>
                )}
              </div>

              <button
                type="submit"
                className="btn btn-brand-accent w-100 btn-lg"
                disabled={submitting || hasUnavailableItems}
              >
                {submitting && (
                  <span className="spinner-border spinner-border-sm me-2" aria-hidden="true" />
                )}
                {submitting ? t('checkout.redirecting') : t('checkout.payWithMp')}
              </button>
            </aside>
          </div>
        </div>
      </form>
    </div>
  );
}
