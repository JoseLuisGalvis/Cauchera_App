import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { checkoutApi } from '../services/checkout.api.js';
import { ApiError } from '../services/apiClient.js';
import { usePageMeta } from '../hooks/usePageMeta.js';
import { useToast } from '../context/ToastContext.jsx';
import { formatPrice } from '../utils/formatPrice.js';
import { ErrorState } from '../components/ErrorState.jsx';

const TIMELINE_STEPS = ['PENDING_PAYMENT', 'PAID', 'PREPARING', 'READY_FOR_PICKUP', 'DELIVERED'];

const POLL_INTERVAL_MS = 5000;
const MAX_POLL_DURATION_MS = 2 * 60 * 1000;

export function OrderStatus() {
  const { code } = useParams();
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const { t } = useTranslation();
  const { notifySuccess, notifyError } = useToast();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState('');
  const [retryingPayment, setRetryingPayment] = useState(false);

  const pollStartRef = useRef(Date.now());

  usePageMeta({
    title: `${t('orderStatus.title')} ${code || ''} — Mi Caucho`,
    description: t('orderStatus.subtitle'),
  });

  const fetchOrder = useCallback(
    async (silent = false) => {
      if (!code || !token) {
        setNotFound(true);
        setLoading(false);
        return;
      }
      if (!silent) {
        setLoading(true);
        setError('');
      }
      try {
        const data = await checkoutApi.getOrderStatus(code, token);
        setOrder(data);
        setNotFound(false);
      } catch (err) {
        if (err instanceof ApiError && err.status === 404) {
          setNotFound(true);
        } else if (!silent) {
          setError(err.message);
        }
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [code, token]
  );

  useEffect(() => {
    pollStartRef.current = Date.now();
    fetchOrder(false);
  }, [fetchOrder]);

  // Poll every 5s up to 2 minutes while payment confirmation is pending
  useEffect(() => {
    if (!order || order.status !== 'PENDING_PAYMENT') return undefined;
    if (order.paymentStatus === 'REJECTED' || order.paymentStatus === 'CANCELLED') {
      return undefined;
    }

    const timer = window.setInterval(() => {
      if (Date.now() - pollStartRef.current >= MAX_POLL_DURATION_MS) {
        window.clearInterval(timer);
        return;
      }
      fetchOrder(true);
    }, POLL_INTERVAL_MS);

    return () => window.clearInterval(timer);
  }, [order, fetchOrder]);

  const handleCopyPickupCode = async () => {
    if (!order?.pickupCode) return;
    try {
      await navigator.clipboard.writeText(order.pickupCode);
      notifySuccess(t('orderStatus.copied'));
    } catch {
      notifyError(t('common.errorGeneric'));
    }
  };

  const handleRetryPayment = async () => {
    setRetryingPayment(true);
    try {
      const res = await checkoutApi.retryPayment(code, token);
      window.location.assign(res.initPoint);
    } catch (err) {
      notifyError(err.message);
      setRetryingPayment(false);
    }
  };

  if (loading) {
    return (
      <div className="container py-5 text-center">
        <div className="spinner-border text-primary" role="status" />
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="container py-5 text-center">
        <div className="surface-card p-5 mx-auto" style={{ maxWidth: '520px' }}>
          <h1 className="h4 mb-2">{t('orderStatus.notFoundTitle')}</h1>
          <p className="text-sm mb-4" style={{ color: 'var(--text-muted)' }}>
            {t('orderStatus.notFoundDesc')}
          </p>
          <Link to="/" className="btn btn-brand-accent px-4">
            {t('notFound.backHome')}
          </Link>
        </div>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="container">
        <ErrorState message={error} onRetry={() => fetchOrder(false)} />
      </div>
    );
  }

  const currentIdx = TIMELINE_STEPS.indexOf(order.status);
  const isCancelled = order.status === 'CANCELLED';
  const isPendingConfirmation =
    order.status === 'PENDING_PAYMENT' &&
    (order.paymentStatus === 'PENDING' || order.paymentStatus === 'NONE');
  const isRejected = order.status === 'PENDING_PAYMENT' && order.paymentStatus === 'REJECTED';

  return (
    <div className="container" style={{ maxWidth: '840px' }}>
      <div className="surface-card p-4 p-md-5 mb-4">
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
          <h1 className="h3 mb-0">
            {t('orderStatus.title')} <code>{order.code}</code>
          </h1>
          <span
            className={`badge fs-6 ${
              isCancelled
                ? 'text-bg-danger'
                : order.status === 'PENDING_PAYMENT'
                  ? 'text-bg-warning'
                  : 'text-bg-success'
            }`}
          >
            {t(`orderStatus.statuses.${order.status}`)}
          </span>
        </div>

        {/* Pending payment state */}
        {isPendingConfirmation && (
          <div className="alert alert-info d-flex align-items-center gap-3 mb-4" role="status">
            <span className="spinner-border spinner-border-sm flex-shrink-0" aria-hidden="true" />
            <div>
              <div className="fw-semibold">{t('orderStatus.confirmingTitle')}</div>
              <div className="text-sm">{t('orderStatus.confirmingDesc')}</div>
            </div>
          </div>
        )}

        {/* Rejected payment -> Retry (RN-09) */}
        {isRejected && (
          <div className="alert alert-danger mb-4" role="alert">
            <div className="fw-semibold mb-1">{t('orderStatus.rejectedTitle')}</div>
            <p className="text-sm mb-3">{t('orderStatus.rejectedDesc')}</p>
            {order.canRetryPayment && (
              <button
                type="button"
                className="btn btn-brand-accent"
                disabled={retryingPayment}
                onClick={handleRetryPayment}
              >
                {retryingPayment && (
                  <span className="spinner-border spinner-border-sm me-2" aria-hidden="true" />
                )}
                {t('orderStatus.retryPaymentBtn')}
              </button>
            )}
          </div>
        )}

        {/* Pickup code box once Paid */}
        {order.pickupCode && (
          <div
            className="border border-warning rounded-3 p-4 text-center mb-4"
            style={{ backgroundColor: 'rgba(242, 183, 5, 0.14)' }}
          >
            <div
              className="text-sm text-uppercase fw-semibold"
              style={{ color: 'var(--text-muted)' }}
            >
              {t('orderStatus.pickupCodeLabel')}
            </div>
            <div className="display-6 fw-bold my-2" style={{ letterSpacing: '4px' }}>
              {order.pickupCode}
            </div>
            <button
              type="button"
              className="btn btn-brand-accent btn-sm px-3 mb-2"
              onClick={handleCopyPickupCode}
            >
              <i className="bi bi-clipboard me-2" aria-hidden="true" />
              {t('orderStatus.copyCode')}
            </button>
            <div className="text-sm" style={{ color: 'var(--text-muted)' }}>
              {t('orderStatus.pickupCodeHint')}
            </div>
          </div>
        )}

        {/* Timeline */}
        <h2 className="h5 mb-3">{t('orderStatus.timelineTitle')}</h2>
        {isCancelled ? (
          <div className="alert alert-secondary mb-4">
            <i className="bi bi-x-circle me-2" aria-hidden="true" />
            {t('orderStatus.cancelledDesc')}
          </div>
        ) : (
          <ol className="list-group mb-4">
            {TIMELINE_STEPS.map((step, idx) => {
              const reached = idx <= currentIdx;
              const event = order.timeline?.find((ev) => ev.status === step);
              return (
                <li
                  key={step}
                  className={`list-group-item d-flex justify-content-between align-items-center ${
                    reached ? 'fw-semibold' : 'opacity-50'
                  }`}
                >
                  <span>
                    <i
                      className={`bi ${
                        reached ? 'bi-check-circle-fill text-success' : 'bi-circle'
                      } me-2`}
                      aria-hidden="true"
                    />
                    {t(`orderStatus.statuses.${step}`)}
                  </span>
                  {event && (
                    <span className="text-sm" style={{ color: 'var(--text-muted)' }}>
                      {new Date(event.at).toLocaleString('es-AR', {
                        timeZone: 'America/Argentina/Buenos_Aires',
                      })}
                    </span>
                  )}
                </li>
              );
            })}
          </ol>
        )}

        {/* Order items */}
        <h2 className="h5 mb-3">{t('orderStatus.itemsTitle')}</h2>
        <div className="table-responsive">
          <table className="table table-sm mb-0">
            <tbody>
              {order.items.map((item, idx) => (
                <tr key={idx}>
                  <td>
                    <div className="fw-semibold">{item.productName}</div>
                    <div className="text-sm" style={{ color: 'var(--text-muted)' }}>
                      {item.tireSize} · x{item.quantity}
                    </div>
                  </td>
                  <td className="text-end align-middle price-value">
                    {formatPrice(item.lineTotal)}
                  </td>
                </tr>
              ))}
              <tr>
                <td className="fw-bold">{t('cart.totalLabel')}</td>
                <td className="text-end fs-5 price-value">{formatPrice(order.total)}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
