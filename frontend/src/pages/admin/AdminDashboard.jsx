import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { adminApi } from '../../services/admin.api.js';
import { formatPrice } from '../../utils/formatPrice.js';

export default function AdminDashboard() {
  const { t } = useTranslation();
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await adminApi.getDashboard();
      setMetrics(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) {
    return (
      <div className="py-5 text-center">
        <div className="spinner-border text-primary" role="status" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="alert alert-danger d-flex justify-content-between align-items-center">
        <span>{error}</span>
        <button type="button" className="btn btn-sm btn-outline-danger" onClick={load}>
          {t('common.retry')}
        </button>
      </div>
    );
  }

  const cards = [
    {
      key: 'activeProducts',
      value: metrics.activeProducts,
      icon: 'bi-disc',
      accent: '',
      to: '/admin/products',
    },
    {
      key: 'outOfStock',
      value: metrics.outOfStockProducts,
      icon: 'bi-x-octagon',
      accent: metrics.outOfStockProducts > 0 ? 'text-danger' : '',
      to: '/admin/inventory',
    },
    {
      key: 'lowStock',
      value: metrics.lowStockProducts,
      icon: 'bi-exclamation-triangle',
      accent: metrics.lowStockProducts > 0 ? 'text-warning' : '',
      to: '/admin/inventory',
    },
    {
      key: 'pendingOrders',
      value: metrics.pendingOrders,
      icon: 'bi-hourglass-split',
      accent: '',
      to: '/admin/orders?status=PENDING_PAYMENT',
    },
    {
      key: 'paidOrders',
      value: metrics.paidOrders,
      icon: 'bi-bag-check',
      accent: 'text-success',
      to: '/admin/orders?status=PAID',
    },
    {
      key: 'needsAttention',
      value: metrics.needsAttentionOrders,
      icon: 'bi-bell-fill',
      accent: metrics.needsAttentionOrders > 0 ? 'text-danger' : '',
      to: '/admin/orders?needsAttention=true',
    },
    {
      key: 'expiredPickups',
      value: metrics.expiredPickupOrders,
      icon: 'bi-calendar-x',
      accent: metrics.expiredPickupOrders > 0 ? 'text-danger' : '',
      to: '/admin/orders?expiredPickup=true',
    },
    {
      key: 'salesToday',
      value: formatPrice(metrics.salesToday),
      icon: 'bi-cash-coin',
      accent: 'price-value',
    },
    {
      key: 'salesMonth',
      value: formatPrice(metrics.salesMonth),
      icon: 'bi-graph-up-arrow',
      accent: 'price-value',
    },
  ];

  return (
    <div>
      <div className="mb-4">
        <h1 className="h3 mb-1">{t('admin.dashboard.title')}</h1>
        <p className="text-sm mb-0" style={{ color: 'var(--text-muted)' }}>
          {t('admin.dashboard.subtitle')}
        </p>
      </div>

      <div className="row g-3">
        {cards.map((card) => {
          const content = (
            <div className="surface-card p-3 h-100 d-flex align-items-center justify-content-between">
              <div>
                <div className="text-sm mb-1" style={{ color: 'var(--text-muted)' }}>
                  {t(`admin.dashboard.${card.key}`)}
                </div>
                <div className={`fs-4 fw-bold ${card.accent}`}>{card.value}</div>
              </div>
              <i className={`bi ${card.icon} fs-2 opacity-50`} aria-hidden="true" />
            </div>
          );

          return (
            <div key={card.key} className="col-12 col-sm-6 col-xl-4">
              {card.to ? (
                <Link to={card.to} className="text-decoration-none text-reset d-block h-100">
                  {content}
                </Link>
              ) : (
                content
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
