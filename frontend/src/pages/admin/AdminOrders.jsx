import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { adminApi } from '../../services/admin.api.js';
import { useToast } from '../../context/ToastContext.jsx';
import { ConfirmModal } from '../../components/ConfirmModal.jsx';
import { formatPrice } from '../../utils/formatPrice.js';

const ORDER_STATUSES = [
  'PENDING_PAYMENT',
  'PAID',
  'PREPARING',
  'READY_FOR_PICKUP',
  'DELIVERED',
  'CANCELLED',
];

function getStatusBadgeClass(status) {
  switch (status) {
    case 'PAID':
      return 'bg-info text-dark';
    case 'PREPARING':
      return 'bg-primary';
    case 'READY_FOR_PICKUP':
      return 'bg-warning text-dark';
    case 'DELIVERED':
      return 'bg-success';
    case 'CANCELLED':
      return 'bg-secondary';
    default:
      return 'bg-dark border';
  }
}

function formatDateTime(iso, lang) {
  if (!iso) return '—';
  return new Intl.DateTimeFormat(lang === 'en' ? 'en-US' : 'es-AR', {
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(new Date(iso));
}

export default function AdminOrders() {
  const { t, i18n } = useTranslation();
  const { notifySuccess, notifyError } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const lang = (i18n.resolvedLanguage || i18n.language || 'es').slice(0, 2);

  const [q, setQ] = useState(searchParams.get('q') || '');
  const [status, setStatus] = useState(searchParams.get('status') || '');
  const [needsAttention, setNeedsAttention] = useState(
    searchParams.get('needsAttention') === 'true'
  );
  const [expiredPickup, setExpiredPickup] = useState(searchParams.get('expiredPickup') === 'true');
  const [page, setPage] = useState(1);

  const [data, setData] = useState({
    items: [],
    pagination: { page: 1, totalPages: 1, total: 0 },
  });
  const [loading, setLoading] = useState(true);

  const [selectedOrder, setSelectedOrder] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [actionBusy, setActionBusy] = useState('');

  // Deliver modal state
  const [deliverOpen, setDeliverOpen] = useState(false);
  const [deliverCode, setDeliverCode] = useState('');
  const [deliverDniOk, setDeliverDniOk] = useState(false);
  const [deliverNotes, setDeliverNotes] = useState('');
  const [deliverError, setDeliverError] = useState('');

  // Refund modal state
  const [refundOpen, setRefundOpen] = useState(false);
  const [refundReason, setRefundReason] = useState('');
  const [refundError, setRefundError] = useState('');

  // Cancel unpaid confirm modal
  const [cancelUnpaidOpen, setCancelUnpaidOpen] = useState(false);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      const result = await adminApi.listOrders({
        q: q.trim(),
        status,
        needsAttention,
        expiredPickup,
        page,
        limit: 12,
      });
      setData(result);
    } catch (err) {
      notifyError(err.message);
    } finally {
      setLoading(false);
    }
  }, [q, status, needsAttention, expiredPickup, page, notifyError]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  useEffect(() => {
    const next = new URLSearchParams();
    if (q.trim()) next.set('q', q.trim());
    if (status) next.set('status', status);
    if (needsAttention) next.set('needsAttention', 'true');
    if (expiredPickup) next.set('expiredPickup', 'true');
    setSearchParams(next, { replace: true });
  }, [q, status, needsAttention, expiredPickup, setSearchParams]);

  const openDetail = async (orderId) => {
    setDetailLoading(true);
    try {
      const detail = await adminApi.getOrder(orderId);
      setSelectedOrder(detail);
    } catch (err) {
      notifyError(err.message);
    } finally {
      setDetailLoading(false);
    }
  };

  const handleStatusTransition = async (targetStatus, reason) => {
    if (!selectedOrder) return;
    setActionBusy(targetStatus);
    try {
      const updated = await adminApi.updateOrderStatus(selectedOrder.id, {
        status: targetStatus,
        ...(reason ? { reason } : {}),
      });
      setSelectedOrder(updated);
      notifySuccess(
        targetStatus === 'READY_FOR_PICKUP'
          ? t('admin.orders.toasts.readyEmailHint')
          : t('admin.orders.toasts.statusUpdated')
      );
      setCancelUnpaidOpen(false);
      await loadOrders();
    } catch (err) {
      notifyError(err.message);
    } finally {
      setActionBusy('');
    }
  };

  const handleVerifyPayment = async () => {
    if (!selectedOrder) return;
    setActionBusy('VERIFY');
    try {
      const result = await adminApi.verifyOrderPayment(selectedOrder.id);
      setSelectedOrder(result.order);
      notifySuccess(
        t('admin.orders.toasts.paymentVerified', {
          count: result.verification?.checkedPayments ?? 0,
        })
      );
      await loadOrders();
    } catch (err) {
      notifyError(err.message);
    } finally {
      setActionBusy('');
    }
  };

  const openDeliverModal = () => {
    setDeliverCode('');
    setDeliverDniOk(false);
    setDeliverNotes('');
    setDeliverError('');
    setDeliverOpen(true);
  };

  const handleDeliverSubmit = async (e) => {
    e.preventDefault();
    if (!selectedOrder) return;
    setDeliverError('');

    const normalizedCode = deliverCode.trim().toUpperCase();
    if (normalizedCode.length < 8) {
      setDeliverError(t('admin.orders.deliverModal.pickupCode'));
      return;
    }
    if (!deliverDniOk) {
      setDeliverError(t('admin.products.form.requiredField'));
      return;
    }

    setActionBusy('DELIVER');
    try {
      const updated = await adminApi.deliverOrder(selectedOrder.id, {
        pickupCode: normalizedCode,
        dniVerified: true,
        ...(deliverNotes.trim() ? { notes: deliverNotes.trim() } : {}),
      });
      setSelectedOrder(updated);
      setDeliverOpen(false);
      notifySuccess(t('admin.orders.deliverModal.success'));
      await loadOrders();
    } catch (err) {
      setDeliverError(err.message);
    } finally {
      setActionBusy('');
    }
  };

  const openRefundModal = () => {
    setRefundReason('');
    setRefundError('');
    setRefundOpen(true);
  };

  const handleRefundSubmit = async (e) => {
    e.preventDefault();
    if (!selectedOrder) return;
    setRefundError('');
    if (refundReason.trim().length < 3) {
      setRefundError(t('admin.products.form.requiredField'));
      return;
    }

    setActionBusy('REFUND');
    try {
      const updated = await adminApi.refundOrder(selectedOrder.id, {
        reason: refundReason.trim(),
      });
      setSelectedOrder(updated);
      setRefundOpen(false);
      notifySuccess(t('admin.orders.refundModal.success'));
      await loadOrders();
    } catch (err) {
      setRefundError(err.message);
    } finally {
      setActionBusy('');
    }
  };

  return (
    <div>
      <div className="mb-3">
        <h1 className="h3 mb-1">{t('admin.orders.title')}</h1>
        <p className="text-sm mb-0" style={{ color: 'var(--text-muted)' }}>
          {t('admin.orders.subtitle')}
        </p>
      </div>

      {/* Filters */}
      <div className="surface-card p-3 mb-3">
        <div className="row g-2 align-items-center">
          <div className="col-12 col-md-5">
            <input
              type="search"
              className="form-control"
              placeholder={t('admin.orders.searchPlaceholder')}
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(1);
              }}
              aria-label={t('admin.orders.searchPlaceholder')}
            />
          </div>
          <div className="col-12 col-sm-6 col-md-3">
            <select
              className="form-select"
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
              }}
              aria-label={t('admin.orders.allStatuses')}
            >
              <option value="">{t('admin.orders.allStatuses')}</option>
              {ORDER_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {t(`orderStatus.states.${st}`)}
                </option>
              ))}
            </select>
          </div>
          <div className="col-6 col-sm-3 col-md-2">
            <div className="form-check">
              <input
                id="filter-attention"
                type="checkbox"
                className="form-check-input"
                checked={needsAttention}
                onChange={(e) => {
                  setNeedsAttention(e.target.checked);
                  setPage(1);
                }}
              />
              <label htmlFor="filter-attention" className="form-check-label text-sm">
                {t('admin.orders.onlyNeedsAttention')}
              </label>
            </div>
          </div>
          <div className="col-6 col-sm-3 col-md-2">
            <div className="form-check">
              <input
                id="filter-expired"
                type="checkbox"
                className="form-check-input"
                checked={expiredPickup}
                onChange={(e) => {
                  setExpiredPickup(e.target.checked);
                  setPage(1);
                }}
              />
              <label htmlFor="filter-expired" className="form-check-label text-sm">
                {t('admin.orders.onlyExpiredPickup')}
              </label>
            </div>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="py-5 text-center">
          <div className="spinner-border text-primary" role="status" />
        </div>
      ) : data.items.length === 0 ? (
        <div className="surface-card p-4 text-center" style={{ color: 'var(--text-muted)' }}>
          {t('admin.orders.empty')}
        </div>
      ) : (
        <>
          <div className="surface-card overflow-hidden">
            <div className="table-responsive">
              <table className="table align-middle mb-0 responsive-admin-table">
                <thead>
                  <tr>
                    <th>{t('admin.orders.columns.order')}</th>
                    <th>{t('admin.orders.columns.customer')}</th>
                    <th>{t('admin.orders.columns.total')}</th>
                    <th>{t('admin.orders.columns.status')}</th>
                    <th>{t('admin.orders.columns.date')}</th>
                    <th className="text-end">{t('common.actions')}</th>
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((order) => (
                    <tr key={order.id}>
                      <td data-label={t('admin.orders.columns.order')}>
                        <div className="fw-semibold">{order.code}</div>
                        {order.pickupCode && (
                          <div
                            className="text-sm font-monospace"
                            style={{ color: 'var(--text-muted)' }}
                          >
                            {t('admin.orders.pickupCodeLabel')}: <strong>{order.pickupCode}</strong>
                          </div>
                        )}
                      </td>
                      <td data-label={t('admin.orders.columns.customer')}>
                        <div>
                          {order.customer.firstName} {order.customer.lastName}
                        </div>
                        <div className="text-sm" style={{ color: 'var(--text-muted)' }}>
                          {order.customer.email} · DNI {order.customer.dni}
                        </div>
                      </td>
                      <td
                        data-label={t('admin.orders.columns.total')}
                        className="price-value fw-semibold"
                      >
                        {formatPrice(order.total)}
                        <div className="text-sm fw-normal" style={{ color: 'var(--text-muted)' }}>
                          {order.totalUnits} u.
                        </div>
                      </td>
                      <td data-label={t('admin.orders.columns.status')}>
                        <div className="d-flex flex-wrap gap-1">
                          <span className={`badge ${getStatusBadgeClass(order.status)}`}>
                            {t(`orderStatus.states.${order.status}`)}
                          </span>
                          {order.needsAttention && (
                            <span className="badge bg-danger">
                              {t('admin.orders.badges.needsAttention')}
                            </span>
                          )}
                          {order.isExpiredPickup && (
                            <span className="badge bg-danger">
                              {t('admin.orders.badges.expiredPickup')}
                            </span>
                          )}
                        </div>
                      </td>
                      <td data-label={t('admin.orders.columns.date')} className="text-sm">
                        {formatDateTime(order.createdAt, lang)}
                      </td>
                      <td className="text-end">
                        <button
                          type="button"
                          className="btn btn-sm btn-primary touch-target"
                          onClick={() => openDetail(order.id)}
                        >
                          <i className="bi bi-eye me-1" aria-hidden="true" />
                          {t('admin.orders.viewDetail')}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {data.pagination.totalPages > 1 && (
            <div className="d-flex justify-content-between align-items-center mt-3">
              <button
                type="button"
                className="btn btn-outline-secondary btn-sm touch-target"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
              >
                {t('common.previous')}
              </button>
              <span className="text-sm" style={{ color: 'var(--text-muted)' }}>
                {data.pagination.page} / {data.pagination.totalPages}
              </span>
              <button
                type="button"
                className="btn btn-outline-secondary btn-sm touch-target"
                disabled={page >= data.pagination.totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                {t('common.next')}
              </button>
            </div>
          )}
        </>
      )}

      {/* Detail Modal */}
      {(detailLoading || selectedOrder) && (
        <div
          className="modal d-block"
          tabIndex="-1"
          role="dialog"
          aria-modal="true"
          style={{ backgroundColor: 'rgba(15, 23, 42, 0.7)' }}
        >
          <div className="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable">
            <div className="modal-content" style={{ backgroundColor: 'var(--surface)' }}>
              {detailLoading || !selectedOrder ? (
                <div className="modal-body py-5 text-center">
                  <div className="spinner-border text-primary" role="status" />
                </div>
              ) : (
                <>
                  <div className="modal-header">
                    <div>
                      <h2 className="modal-title h5 mb-1">
                        {t('admin.orders.detailTitle', { code: selectedOrder.code })}
                      </h2>
                      <div className="d-flex flex-wrap gap-1">
                        <span className={`badge ${getStatusBadgeClass(selectedOrder.status)}`}>
                          {t(`orderStatus.states.${selectedOrder.status}`)}
                        </span>
                        {selectedOrder.needsAttention && (
                          <span className="badge bg-danger">
                            {t('admin.orders.badges.needsAttention')}
                          </span>
                        )}
                        {selectedOrder.isExpiredPickup && (
                          <span className="badge bg-danger">
                            {t('admin.orders.badges.expiredPickup')}
                          </span>
                        )}
                      </div>
                    </div>
                    <button
                      type="button"
                      className="btn-close"
                      aria-label={t('common.close')}
                      onClick={() => setSelectedOrder(null)}
                    />
                  </div>

                  <div className="modal-body d-flex flex-column gap-3">
                    {selectedOrder.needsAttention && selectedOrder.attentionReason && (
                      <div className="alert alert-danger mb-0 py-2">
                        <strong>{t('admin.orders.badges.needsAttention')}:</strong>{' '}
                        {selectedOrder.attentionReason}
                      </div>
                    )}

                    {/* Action Bar */}
                    <div className="d-flex flex-wrap gap-2">
                      {selectedOrder.allowedActions.includes('VERIFY_PAYMENT') && (
                        <button
                          type="button"
                          className="btn btn-outline-info btn-sm touch-target"
                          disabled={Boolean(actionBusy)}
                          onClick={handleVerifyPayment}
                        >
                          <i className="bi bi-arrow-repeat me-1" aria-hidden="true" />
                          {actionBusy === 'VERIFY'
                            ? t('admin.orders.actions.verifyingPayment')
                            : t('admin.orders.actions.verifyPayment')}
                        </button>
                      )}

                      {selectedOrder.allowedActions.includes('MARK_PREPARING') && (
                        <button
                          type="button"
                          className="btn btn-primary btn-sm touch-target"
                          disabled={Boolean(actionBusy)}
                          onClick={() => handleStatusTransition('PREPARING')}
                        >
                          <i className="bi bi-box-seam me-1" aria-hidden="true" />
                          {t('admin.orders.actions.startPreparing')}
                        </button>
                      )}

                      {selectedOrder.allowedActions.includes('MARK_READY_FOR_PICKUP') && (
                        <button
                          type="button"
                          className="btn btn-warning btn-sm touch-target"
                          disabled={Boolean(actionBusy)}
                          onClick={() => handleStatusTransition('READY_FOR_PICKUP')}
                        >
                          <i className="bi bi-bell me-1" aria-hidden="true" />
                          {t('admin.orders.actions.markReady')}
                        </button>
                      )}

                      {selectedOrder.allowedActions.includes('DELIVER') && (
                        <button
                          type="button"
                          className="btn btn-success btn-sm touch-target"
                          disabled={Boolean(actionBusy)}
                          onClick={openDeliverModal}
                        >
                          <i className="bi bi-check2-circle me-1" aria-hidden="true" />
                          {t('admin.orders.actions.deliver')}
                        </button>
                      )}

                      {selectedOrder.allowedActions.includes('REFUND') && (
                        <button
                          type="button"
                          className="btn btn-outline-danger btn-sm touch-target"
                          disabled={Boolean(actionBusy)}
                          onClick={openRefundModal}
                        >
                          <i className="bi bi-arrow-counterclockwise me-1" aria-hidden="true" />
                          {t('admin.orders.actions.refund')}
                        </button>
                      )}

                      {selectedOrder.allowedActions.includes('CANCEL_UNPAID') && (
                        <button
                          type="button"
                          className="btn btn-outline-secondary btn-sm touch-target"
                          disabled={Boolean(actionBusy)}
                          onClick={() => setCancelUnpaidOpen(true)}
                        >
                          <i className="bi bi-x-circle me-1" aria-hidden="true" />
                          {t('admin.orders.actions.cancelUnpaid')}
                        </button>
                      )}
                    </div>

                    {/* Customer & Pickup Summary */}
                    <div className="row g-3">
                      <div className="col-12 col-md-6">
                        <div className="p-3 rounded border h-100">
                          <h3 className="h6 mb-2">{t('admin.orders.customerSection')}</h3>
                          <div className="fw-semibold">
                            {selectedOrder.customer.firstName} {selectedOrder.customer.lastName}
                          </div>
                          <div className="text-sm">{selectedOrder.customer.email}</div>
                          <div className="text-sm">Tel: {selectedOrder.customer.phone}</div>
                          <div className="text-sm">DNI: {selectedOrder.customer.dni}</div>
                        </div>
                      </div>
                      <div className="col-12 col-md-6">
                        <div className="p-3 rounded border h-100">
                          <div className="text-sm" style={{ color: 'var(--text-muted)' }}>
                            {t('admin.orders.pickupCodeLabel')}
                          </div>
                          <div className="fs-4 fw-bold font-monospace mb-2">
                            {selectedOrder.pickupCode || '—'}
                          </div>
                          <div className="text-sm">
                            {t('admin.orders.readyAtLabel')}:{' '}
                            {formatDateTime(selectedOrder.readyAt, lang)}
                          </div>
                          <div className="text-sm">
                            {t('admin.orders.deadlineLabel')}:{' '}
                            {formatDateTime(selectedOrder.pickupDeadlineAt, lang)}
                          </div>
                          {selectedOrder.deliveredAt && (
                            <div className="text-sm text-success fw-semibold">
                              {t('admin.orders.deliveredAtLabel')}:{' '}
                              {formatDateTime(selectedOrder.deliveredAt, lang)}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Items */}
                    <div>
                      <h3 className="h6 mb-2">{t('admin.orders.itemsSection')}</h3>
                      <div className="list-group">
                        {selectedOrder.items.map((item) => (
                          <div
                            key={item.id}
                            className="list-group-item d-flex justify-content-between align-items-center"
                            style={{ backgroundColor: 'transparent', color: 'inherit' }}
                          >
                            <div>
                              <div className="fw-semibold">
                                {item.quantity}x {item.productName}
                              </div>
                              <div className="text-sm" style={{ color: 'var(--text-muted)' }}>
                                {item.tireSize} · SKU {item.sku}
                              </div>
                            </div>
                            <div className="price-value fw-semibold">
                              {formatPrice(item.lineTotal)}
                            </div>
                          </div>
                        ))}
                        <div
                          className="list-group-item d-flex justify-content-between align-items-center fw-bold"
                          style={{ backgroundColor: 'transparent', color: 'inherit' }}
                        >
                          <span>{t('admin.orders.columns.total')}</span>
                          <span className="price-value">{formatPrice(selectedOrder.total)}</span>
                        </div>
                      </div>
                    </div>

                    {/* Payments */}
                    <div>
                      <h3 className="h6 mb-2">{t('admin.orders.paymentsSection')}</h3>
                      {selectedOrder.payments.length === 0 ? (
                        <p className="text-sm mb-0" style={{ color: 'var(--text-muted)' }}>
                          {t('admin.orders.noPayments')}
                        </p>
                      ) : (
                        <div className="list-group">
                          {selectedOrder.payments.map((p) => (
                            <div
                              key={p.id}
                              className="list-group-item d-flex justify-content-between align-items-center flex-wrap gap-2"
                              style={{ backgroundColor: 'transparent', color: 'inherit' }}
                            >
                              <div>
                                <div className="fw-semibold font-monospace">
                                  MP #{p.mpPaymentId}
                                </div>
                                <div className="text-sm" style={{ color: 'var(--text-muted)' }}>
                                  {p.paymentType || '—'} · {p.statusDetail || '—'} ·{' '}
                                  {formatDateTime(p.updatedAt, lang)}
                                </div>
                              </div>
                              <div className="text-end">
                                <span className="badge bg-secondary me-2">{p.status}</span>
                                <span className="price-value fw-semibold">
                                  {formatPrice(p.amount)}
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Status History */}
                    <div>
                      <h3 className="h6 mb-2">{t('admin.orders.historySection')}</h3>
                      <ul className="list-unstyled mb-0 d-flex flex-column gap-2">
                        {selectedOrder.history.map((h) => (
                          <li key={h.id} className="p-2 rounded border text-sm">
                            <div className="d-flex justify-content-between flex-wrap gap-1">
                              <strong>
                                {h.fromStatus ? `${h.fromStatus} → ` : ''}
                                {h.toStatus}
                              </strong>
                              <span style={{ color: 'var(--text-muted)' }}>
                                {formatDateTime(h.at, lang)}
                              </span>
                            </div>
                            <div style={{ color: 'var(--text-muted)' }}>
                              {h.actorType}
                              {h.adminEmail ? ` (${h.adminEmail})` : ''}
                              {h.reason ? ` — ${h.reason}` : ''}
                            </div>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="modal-footer">
                    <button
                      type="button"
                      className="btn btn-outline-secondary touch-target"
                      onClick={() => setSelectedOrder(null)}
                    >
                      {t('common.close')}
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Deliver Modal */}
      {deliverOpen && selectedOrder && (
        <div
          className="modal d-block"
          tabIndex="-1"
          role="dialog"
          aria-modal="true"
          style={{ backgroundColor: 'rgba(15, 23, 42, 0.78)' }}
        >
          <div className="modal-dialog modal-dialog-centered">
            <form
              className="modal-content"
              style={{ backgroundColor: 'var(--surface)' }}
              onSubmit={handleDeliverSubmit}
            >
              <div className="modal-header">
                <h2 className="modal-title h5 mb-0">{t('admin.orders.deliverModal.title')}</h2>
                <button
                  type="button"
                  className="btn-close"
                  aria-label={t('common.close')}
                  onClick={() => setDeliverOpen(false)}
                />
              </div>
              <div className="modal-body d-flex flex-column gap-3">
                <p className="text-sm mb-0" style={{ color: 'var(--text-muted)' }}>
                  {t('admin.orders.deliverModal.subtitle')}
                </p>

                {deliverError && <div className="alert alert-danger py-2 mb-0">{deliverError}</div>}

                <div>
                  <label htmlFor="deliver-code" className="form-label">
                    {t('admin.orders.deliverModal.pickupCode')}
                  </label>
                  <input
                    id="deliver-code"
                    type="text"
                    className="form-control font-monospace text-uppercase"
                    maxLength={12}
                    placeholder={t('admin.orders.deliverModal.pickupCodePlaceholder')}
                    value={deliverCode}
                    onChange={(e) => setDeliverCode(e.target.value.toUpperCase())}
                    required
                  />
                </div>

                <div className="form-check">
                  <input
                    id="deliver-dni"
                    type="checkbox"
                    className="form-check-input"
                    checked={deliverDniOk}
                    onChange={(e) => setDeliverDniOk(e.target.checked)}
                    required
                  />
                  <label htmlFor="deliver-dni" className="form-check-label">
                    {t('admin.orders.deliverModal.dniVerified', {
                      dni: selectedOrder.customer.dni,
                      name: `${selectedOrder.customer.firstName} ${selectedOrder.customer.lastName}`,
                    })}
                  </label>
                </div>

                <div>
                  <label htmlFor="deliver-notes" className="form-label">
                    {t('admin.orders.deliverModal.notes')}
                  </label>
                  <input
                    id="deliver-notes"
                    type="text"
                    className="form-control"
                    maxLength={255}
                    placeholder={t('admin.orders.deliverModal.notesPlaceholder')}
                    value={deliverNotes}
                    onChange={(e) => setDeliverNotes(e.target.value)}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-outline-secondary touch-target"
                  onClick={() => setDeliverOpen(false)}
                >
                  {t('common.cancel')}
                </button>
                <button
                  type="submit"
                  className="btn btn-success touch-target"
                  disabled={actionBusy === 'DELIVER'}
                >
                  {t('admin.orders.deliverModal.confirmBtn')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Refund Irreversible Modal */}
      {refundOpen && selectedOrder && (
        <div
          className="modal d-block"
          tabIndex="-1"
          role="dialog"
          aria-modal="true"
          style={{ backgroundColor: 'rgba(15, 23, 42, 0.78)' }}
        >
          <div className="modal-dialog modal-dialog-centered">
            <form
              className="modal-content"
              style={{ backgroundColor: 'var(--surface)' }}
              onSubmit={handleRefundSubmit}
            >
              <div className="modal-header">
                <h2 className="modal-title h5 mb-0 text-danger">
                  {t('admin.orders.refundModal.title')}
                </h2>
                <button
                  type="button"
                  className="btn-close"
                  aria-label={t('common.close')}
                  onClick={() => setRefundOpen(false)}
                />
              </div>
              <div className="modal-body d-flex flex-column gap-3">
                <div className="alert alert-danger py-2 mb-0">
                  {t('admin.orders.refundModal.warning')}
                </div>

                {refundError && <div className="alert alert-warning py-2 mb-0">{refundError}</div>}

                <div>
                  <label htmlFor="refund-reason" className="form-label">
                    {t('admin.orders.refundModal.reason')}
                  </label>
                  <textarea
                    id="refund-reason"
                    className="form-control"
                    rows={3}
                    maxLength={255}
                    placeholder={t('admin.orders.refundModal.reasonPlaceholder')}
                    value={refundReason}
                    onChange={(e) => setRefundReason(e.target.value)}
                    required
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-outline-secondary touch-target"
                  onClick={() => setRefundOpen(false)}
                >
                  {t('common.cancel')}
                </button>
                <button
                  type="submit"
                  className="btn btn-danger touch-target"
                  disabled={actionBusy === 'REFUND'}
                >
                  {t('admin.orders.refundModal.confirmBtn')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Cancel Unpaid Modal */}
      <ConfirmModal
        open={cancelUnpaidOpen && Boolean(selectedOrder)}
        title={t('admin.orders.cancelUnpaidModal.title')}
        message={t('admin.orders.cancelUnpaidModal.message', {
          code: selectedOrder?.code || '',
        })}
        confirmLabel={t('admin.orders.cancelUnpaidModal.confirmBtn')}
        confirmVariant="danger"
        loading={actionBusy === 'CANCELLED'}
        onCancel={() => setCancelUnpaidOpen(false)}
        onConfirm={() =>
          handleStatusTransition('CANCELLED', 'Cancelado por administrador (sin pago)')
        }
      />
    </div>
  );
}
