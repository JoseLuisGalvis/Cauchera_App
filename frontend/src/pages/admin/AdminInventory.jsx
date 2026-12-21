import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { adminApi } from '../../services/admin.api.js';
import { useToast } from '../../context/ToastContext.jsx';
import { formatTireSize } from '../../utils/formatTireSize.js';

export default function AdminInventory() {
  const { t } = useTranslation();
  const { notifySuccess, notifyError } = useToast();

  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1 });
  const [search, setSearch] = useState('');
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [outOfStockOnly, setOutOfStockOnly] = useState(false);
  const [loading, setLoading] = useState(true);

  const [movementTarget, setMovementTarget] = useState(null);
  const [movementForm, setMovementForm] = useState({ type: 'IN', quantity: 1, reason: '' });
  const [saving, setSaving] = useState(false);

  const [minStockTarget, setMinStockTarget] = useState(null);
  const [minStockValue, setMinStockValue] = useState(4);

  const [historyTarget, setHistoryTarget] = useState(null);
  const [historyItems, setHistoryItems] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  const loadInventory = useCallback(
    async (page = 1) => {
      setLoading(true);
      try {
        const res = await adminApi.listInventory({
          q: search.trim() || undefined,
          lowStockOnly: lowStockOnly || undefined,
          outOfStockOnly: outOfStockOnly || undefined,
          page,
          limit: 16,
        });
        setItems(res.items);
        setPagination(res.pagination);
      } catch (err) {
        notifyError(err.message);
      } finally {
        setLoading(false);
      }
    },
    [search, lowStockOnly, outOfStockOnly, notifyError]
  );

  useEffect(() => {
    loadInventory(1);
  }, [loadInventory]);

  const handleSaveMovement = async (e) => {
    e.preventDefault();
    if (!movementTarget) return;
    setSaving(true);
    try {
      await adminApi.createInventoryMovement(movementTarget.productId, {
        type: movementForm.type,
        quantity: Number(movementForm.quantity),
        reason: movementForm.reason.trim(),
      });
      notifySuccess(t('admin.inventory.movementModal.saved'));
      setMovementTarget(null);
      setMovementForm({ type: 'IN', quantity: 1, reason: '' });
      loadInventory(pagination.page);
    } catch (err) {
      notifyError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveMinStock = async (e) => {
    e.preventDefault();
    if (!minStockTarget) return;
    setSaving(true);
    try {
      await adminApi.updateMinStock(minStockTarget.productId, Number(minStockValue));
      notifySuccess(t('admin.inventory.minStockModal.saved'));
      setMinStockTarget(null);
      loadInventory(pagination.page);
    } catch (err) {
      notifyError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const openHistory = async (item) => {
    setHistoryTarget(item);
    setHistoryLoading(true);
    try {
      const res = await adminApi.listInventoryMovements(item.productId);
      setHistoryItems(res.items || []);
    } catch (err) {
      notifyError(err.message);
    } finally {
      setHistoryLoading(false);
    }
  };

  const renderBadge = (item) => {
    if (item.stock <= 0) {
      return <span className="badge text-bg-danger">{t('admin.inventory.badges.outOfStock')}</span>;
    }
    if (item.isLowStock) {
      return <span className="badge text-bg-warning">{t('admin.inventory.badges.lowStock')}</span>;
    }
    return <span className="badge text-bg-success">{t('admin.inventory.badges.inStock')}</span>;
  };

  return (
    <div>
      <h1 className="h3 mb-4">{t('admin.inventory.title')}</h1>

      <div className="surface-card p-3 mb-3">
        <div className="row g-2 align-items-center">
          <div className="col-12 col-md-6">
            <input
              type="search"
              className="form-control"
              placeholder={t('admin.inventory.searchPlaceholder')}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="col-6 col-md-3">
            <div className="form-check">
              <input
                id="inv-low"
                type="checkbox"
                className="form-check-input"
                checked={lowStockOnly}
                onChange={(e) => setLowStockOnly(e.target.checked)}
              />
              <label htmlFor="inv-low" className="form-check-label">
                {t('admin.inventory.onlyLowStock')}
              </label>
            </div>
          </div>
          <div className="col-6 col-md-3">
            <div className="form-check">
              <input
                id="inv-out"
                type="checkbox"
                className="form-check-input"
                checked={outOfStockOnly}
                onChange={(e) => setOutOfStockOnly(e.target.checked)}
              />
              <label htmlFor="inv-out" className="form-check-label">
                {t('admin.inventory.onlyOutOfStock')}
              </label>
            </div>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="py-5 text-center">
          <div className="spinner-border text-primary" role="status" />
        </div>
      ) : (
        <div className="table-responsive">
          <table className="table align-middle admin-table-cards mb-0">
            <thead>
              <tr>
                <th>{t('admin.inventory.columns.product')}</th>
                <th>{t('admin.inventory.columns.sku')}</th>
                <th>{t('admin.inventory.columns.stock')}</th>
                <th>{t('admin.inventory.columns.minStock')}</th>
                <th>{t('admin.inventory.columns.status')}</th>
                <th className="text-end">{t('common.actions')}</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.productId}>
                  <td data-label={t('admin.inventory.columns.product')}>
                    <div className="fw-semibold">
                      {item.brand} {item.model}
                    </div>
                    <div className="text-sm" style={{ color: 'var(--text-muted)' }}>
                      {formatTireSize(item)}
                    </div>
                  </td>
                  <td data-label={t('admin.inventory.columns.sku')}>
                    <code>{item.sku}</code>
                  </td>
                  <td data-label={t('admin.inventory.columns.stock')} className="fw-bold fs-5">
                    {item.stock}
                  </td>
                  <td data-label={t('admin.inventory.columns.minStock')}>{item.minStock}</td>
                  <td data-label={t('admin.inventory.columns.status')}>{renderBadge(item)}</td>
                  <td data-label={t('common.actions')} className="text-end">
                    <div className="d-inline-flex flex-wrap gap-2">
                      <button
                        type="button"
                        className="btn btn-sm btn-brand-accent"
                        onClick={() => {
                          setMovementTarget(item);
                          setMovementForm({ type: 'IN', quantity: 1, reason: '' });
                        }}
                      >
                        {t('admin.inventory.moveBtn')}
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-secondary touch-target"
                        onClick={() => {
                          setMinStockTarget(item);
                          setMinStockValue(item.minStock);
                        }}
                      >
                        {t('admin.inventory.minStockBtn')}
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-primary touch-target"
                        onClick={() => openHistory(item)}
                      >
                        {t('admin.inventory.historyBtn')}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {movementTarget && (
        <div
          className="modal d-block"
          tabIndex="-1"
          role="dialog"
          aria-modal="true"
          style={{ backgroundColor: 'rgba(15, 23, 42, 0.6)' }}
        >
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content surface-card">
              <div className="modal-header">
                <h2 className="modal-title h5 mb-0">
                  {t('admin.inventory.movementModal.title')} — {movementTarget.sku}
                </h2>
                <button
                  type="button"
                  className="btn-close"
                  aria-label={t('common.close')}
                  onClick={() => setMovementTarget(null)}
                />
              </div>
              <form onSubmit={handleSaveMovement}>
                <div className="modal-body">
                  <div className="mb-3">
                    <label className="form-label">{t('admin.inventory.movementModal.type')}</label>
                    <select
                      className="form-select"
                      value={movementForm.type}
                      onChange={(e) => setMovementForm({ ...movementForm, type: e.target.value })}
                    >
                      <option value="IN">{t('admin.inventory.movementModal.typeIn')}</option>
                      <option value="OUT">{t('admin.inventory.movementModal.typeOut')}</option>
                      <option value="ADJUST">
                        {t('admin.inventory.movementModal.typeAdjust')}
                      </option>
                    </select>
                  </div>
                  <div className="mb-3">
                    <label className="form-label">
                      {t('admin.inventory.movementModal.quantity')}
                    </label>
                    <input
                      type="number"
                      className="form-control"
                      value={movementForm.quantity}
                      onChange={(e) =>
                        setMovementForm({ ...movementForm, quantity: e.target.value })
                      }
                      required
                    />
                    {movementForm.type === 'ADJUST' && (
                      <div className="form-text">
                        {t('admin.inventory.movementModal.adjustHint')}
                      </div>
                    )}
                  </div>
                  <div className="mb-0">
                    <label className="form-label">
                      {t('admin.inventory.movementModal.reason')}
                    </label>
                    <input
                      className="form-control"
                      minLength={3}
                      placeholder={t('admin.inventory.movementModal.reasonPlaceholder')}
                      value={movementForm.reason}
                      onChange={(e) => setMovementForm({ ...movementForm, reason: e.target.value })}
                      required
                    />
                  </div>
                </div>
                <div className="modal-footer">
                  <button
                    type="button"
                    className="btn btn-outline-secondary touch-target"
                    onClick={() => setMovementTarget(null)}
                  >
                    {t('common.cancel')}
                  </button>
                  <button type="submit" className="btn btn-brand-accent" disabled={saving}>
                    {saving ? t('common.saving') : t('common.save')}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {minStockTarget && (
        <div
          className="modal d-block"
          tabIndex="-1"
          role="dialog"
          aria-modal="true"
          style={{ backgroundColor: 'rgba(15, 23, 42, 0.6)' }}
        >
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content surface-card">
              <div className="modal-header">
                <h2 className="modal-title h5 mb-0">
                  {t('admin.inventory.minStockModal.title')} — {minStockTarget.sku}
                </h2>
                <button
                  type="button"
                  className="btn-close"
                  aria-label={t('common.close')}
                  onClick={() => setMinStockTarget(null)}
                />
              </div>
              <form onSubmit={handleSaveMinStock}>
                <div className="modal-body">
                  <label className="form-label">{t('admin.inventory.minStockModal.label')}</label>
                  <input
                    type="number"
                    min="0"
                    className="form-control"
                    value={minStockValue}
                    onChange={(e) => setMinStockValue(e.target.value)}
                    required
                  />
                </div>
                <div className="modal-footer">
                  <button
                    type="button"
                    className="btn btn-outline-secondary touch-target"
                    onClick={() => setMinStockTarget(null)}
                  >
                    {t('common.cancel')}
                  </button>
                  <button type="submit" className="btn btn-brand-accent" disabled={saving}>
                    {saving ? t('common.saving') : t('common.save')}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {historyTarget && (
        <div
          className="modal d-block"
          tabIndex="-1"
          role="dialog"
          aria-modal="true"
          style={{ backgroundColor: 'rgba(15, 23, 42, 0.6)' }}
        >
          <div className="modal-dialog modal-lg modal-dialog-scrollable">
            <div className="modal-content surface-card">
              <div className="modal-header">
                <h2 className="modal-title h5 mb-0">
                  {t('admin.inventory.historyModal.title')} — {historyTarget.sku}
                </h2>
                <button
                  type="button"
                  className="btn-close"
                  aria-label={t('common.close')}
                  onClick={() => setHistoryTarget(null)}
                />
              </div>
              <div className="modal-body">
                {historyLoading ? (
                  <div className="py-4 text-center">
                    <div className="spinner-border text-primary" role="status" />
                  </div>
                ) : historyItems.length === 0 ? (
                  <p className="mb-0" style={{ color: 'var(--text-muted)' }}>
                    {t('admin.inventory.historyModal.empty')}
                  </p>
                ) : (
                  <div className="table-responsive">
                    <table className="table table-sm align-middle admin-table-cards mb-0">
                      <thead>
                        <tr>
                          <th>{t('admin.inventory.historyModal.date')}</th>
                          <th>{t('admin.inventory.historyModal.type')}</th>
                          <th>{t('admin.inventory.historyModal.quantity')}</th>
                          <th>{t('admin.inventory.historyModal.reason')}</th>
                          <th>{t('admin.inventory.historyModal.actor')}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {historyItems.map((mov) => (
                          <tr key={mov.id}>
                            <td data-label={t('admin.inventory.historyModal.date')}>
                              {new Date(mov.createdAt).toLocaleString('es-AR', {
                                timeZone: 'America/Argentina/Buenos_Aires',
                              })}
                            </td>
                            <td data-label={t('admin.inventory.historyModal.type')}>
                              <span className="badge text-bg-secondary">{mov.type}</span>
                            </td>
                            <td
                              data-label={t('admin.inventory.historyModal.quantity')}
                              className={`fw-bold ${mov.quantity > 0 ? 'text-success' : 'text-danger'}`}
                            >
                              {mov.quantity > 0 ? `+${mov.quantity}` : mov.quantity}
                            </td>
                            <td data-label={t('admin.inventory.historyModal.reason')}>
                              {mov.reason}
                            </td>
                            <td data-label={t('admin.inventory.historyModal.actor')}>
                              {mov.adminEmail || 'SYSTEM'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-outline-secondary touch-target"
                  onClick={() => setHistoryTarget(null)}
                >
                  {t('common.close')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
