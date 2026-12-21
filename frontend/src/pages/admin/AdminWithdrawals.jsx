import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { adminApi } from '../../services/admin.api.js';
import { useToast } from '../../context/ToastContext.jsx';
import { formatPrice } from '../../utils/formatPrice.js';

const STATUSES = ['PENDING', 'APPROVED', 'COMPLETED', 'REJECTED'];

function statusBadge(status) {
  switch (status) {
    case 'PENDING':
      return 'bg-warning text-dark';
    case 'APPROVED':
      return 'bg-info text-dark';
    case 'COMPLETED':
      return 'bg-success';
    case 'REJECTED':
      return 'bg-secondary';
    default:
      return 'bg-dark';
  }
}

export default function AdminWithdrawals() {
  const { t, i18n } = useTranslation();
  const { notifySuccess, notifyError } = useToast();
  const lang = (i18n.resolvedLanguage || i18n.language || 'es').slice(0, 2);

  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState({
    items: [],
    pagination: { page: 1, totalPages: 1, total: 0 },
  });

  const [editing, setEditing] = useState(null);
  const [nextStatus, setNextStatus] = useState('APPROVED');
  const [resolutionNotes, setResolutionNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminApi.listWithdrawals({ status: statusFilter, page, limit: 12 });
      setData(res);
    } catch (err) {
      notifyError(err.message);
    } finally {
      setLoading(false);
    }
  }, [statusFilter, page, notifyError]);

  useEffect(() => {
    load();
  }, [load]);

  const openResolveModal = (item) => {
    setEditing(item);
    setNextStatus(item.status === 'PENDING' ? 'APPROVED' : item.status);
    setResolutionNotes(item.resolutionNotes || '');
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      await adminApi.updateWithdrawal(editing.id, {
        status: nextStatus,
        ...(resolutionNotes.trim() ? { resolutionNotes: resolutionNotes.trim() } : {}),
      });
      notifySuccess(t('admin.withdrawals.saved'));
      setEditing(null);
      await load();
    } catch (err) {
      notifyError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const formatDate = (iso) =>
    new Intl.DateTimeFormat(lang === 'en' ? 'en-US' : 'es-AR', {
      dateStyle: 'short',
      timeStyle: 'short',
    }).format(new Date(iso));

  return (
    <div>
      <div className="mb-3">
        <h1 className="h3 mb-1">{t('admin.withdrawals.title')}</h1>
        <p className="text-sm mb-0" style={{ color: 'var(--text-muted)' }}>
          {t('admin.withdrawals.subtitle')}
        </p>
      </div>

      <div className="surface-card p-3 mb-3">
        <div className="row g-2 align-items-center">
          <div className="col-12 col-sm-6 col-md-4">
            <select
              className="form-select"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              aria-label={t('admin.withdrawals.allStatuses')}
            >
              <option value="">{t('admin.withdrawals.allStatuses')}</option>
              {STATUSES.map((st) => (
                <option key={st} value={st}>
                  {t(`admin.withdrawals.statuses.${st}`)}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="py-5 text-center">
          <div className="spinner-border text-primary" role="status" />
        </div>
      ) : data.items.length === 0 ? (
        <div className="surface-card p-4 text-center" style={{ color: 'var(--text-muted)' }}>
          {t('admin.withdrawals.empty')}
        </div>
      ) : (
        <>
          <div className="surface-card overflow-hidden">
            <div className="table-responsive">
              <table className="table align-middle mb-0 responsive-admin-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>{t('admin.withdrawals.columns.order')}</th>
                    <th>{t('admin.withdrawals.columns.customer')}</th>
                    <th>{t('admin.withdrawals.columns.reason')}</th>
                    <th>{t('admin.withdrawals.columns.status')}</th>
                    <th>{t('admin.withdrawals.columns.date')}</th>
                    <th className="text-end">{t('common.actions')}</th>
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((item) => (
                    <tr key={item.id}>
                      <td data-label="#">#{item.id}</td>
                      <td data-label={t('admin.withdrawals.columns.order')}>
                        <Link
                          to={`/admin/orders?q=${encodeURIComponent(item.orderCode)}`}
                          className="fw-semibold text-decoration-none"
                        >
                          {item.orderCode}
                        </Link>
                        <div className="text-sm price-value" style={{ color: 'var(--text-muted)' }}>
                          {formatPrice(item.orderTotal)} ·{' '}
                          {t(`orderStatus.states.${item.orderStatus}`)}
                        </div>
                      </td>
                      <td data-label={t('admin.withdrawals.columns.customer')}>
                        <div>{item.customerName}</div>
                        <div className="text-sm" style={{ color: 'var(--text-muted)' }}>
                          {item.email}
                        </div>
                      </td>
                      <td data-label={t('admin.withdrawals.columns.reason')} className="text-sm">
                        {item.reason || '—'}
                        {item.resolutionNotes && (
                          <div style={{ color: 'var(--text-muted)' }}>
                            <strong>{t('admin.withdrawals.notesLabel')}:</strong>{' '}
                            {item.resolutionNotes}
                          </div>
                        )}
                      </td>
                      <td data-label={t('admin.withdrawals.columns.status')}>
                        <span className={`badge ${statusBadge(item.status)}`}>
                          {t(`admin.withdrawals.statuses.${item.status}`)}
                        </span>
                      </td>
                      <td data-label={t('admin.withdrawals.columns.date')} className="text-sm">
                        {formatDate(item.createdAt)}
                      </td>
                      <td className="text-end">
                        <button
                          type="button"
                          className="btn btn-sm btn-primary touch-target"
                          onClick={() => openResolveModal(item)}
                        >
                          {t('admin.withdrawals.resolveBtn')}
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

      {editing && (
        <div
          className="modal d-block"
          tabIndex="-1"
          role="dialog"
          aria-modal="true"
          style={{ backgroundColor: 'rgba(15, 23, 42, 0.75)' }}
        >
          <div className="modal-dialog modal-dialog-centered">
            <form
              className="modal-content"
              style={{ backgroundColor: 'var(--surface)' }}
              onSubmit={handleSave}
            >
              <div className="modal-header">
                <h2 className="modal-title h5 mb-0">
                  {t('admin.withdrawals.modalTitle', {
                    id: editing.id,
                    code: editing.orderCode,
                  })}
                </h2>
                <button
                  type="button"
                  className="btn-close"
                  aria-label={t('common.close')}
                  onClick={() => setEditing(null)}
                />
              </div>
              <div className="modal-body d-flex flex-column gap-3">
                <div>
                  <label htmlFor="withdrawal-status" className="form-label">
                    {t('admin.withdrawals.columns.status')}
                  </label>
                  <select
                    id="withdrawal-status"
                    className="form-select"
                    value={nextStatus}
                    onChange={(e) => setNextStatus(e.target.value)}
                  >
                    <option value="APPROVED">{t('admin.withdrawals.statuses.APPROVED')}</option>
                    <option value="COMPLETED">{t('admin.withdrawals.statuses.COMPLETED')}</option>
                    <option value="REJECTED">{t('admin.withdrawals.statuses.REJECTED')}</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="withdrawal-notes" className="form-label">
                    {t('admin.withdrawals.notesLabel')}
                  </label>
                  <textarea
                    id="withdrawal-notes"
                    className="form-control"
                    rows={3}
                    maxLength={500}
                    value={resolutionNotes}
                    onChange={(e) => setResolutionNotes(e.target.value)}
                    placeholder={t('admin.withdrawals.notesPlaceholder')}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-outline-secondary touch-target"
                  onClick={() => setEditing(null)}
                >
                  {t('common.cancel')}
                </button>
                <button type="submit" className="btn btn-primary touch-target" disabled={saving}>
                  {t('common.save')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
