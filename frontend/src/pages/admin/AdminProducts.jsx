import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { adminApi } from '../../services/admin.api.js';
import { useToast } from '../../context/ToastContext.jsx';
import { ConfirmModal } from '../../components/ConfirmModal.jsx';
import { formatPrice } from '../../utils/formatPrice.js';
import { formatTireSize } from '../../utils/formatTireSize.js';

const EMPTY_FORM = {
  sku: '',
  slug: '',
  brandId: '',
  model: '',
  width: 205,
  profile: 55,
  rimDiameter: 16,
  loadIndex: '91',
  speedIndex: 'V',
  construction: 'R',
  application: 'Auto',
  descriptionEs: '',
  descriptionEn: '',
  compatibleVehiclesEs: '',
  compatibleVehiclesEn: '',
  price: '',
  isFeatured: false,
  initialStock: 0,
  minStock: 4,
};

export default function AdminProducts() {
  const { t } = useTranslation();
  const { notifySuccess, notifyError } = useToast();

  const [items, setItems] = useState([]);
  const [brands, setBrands] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);

  const [editingId, setEditingId] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [images, setImages] = useState([]);
  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [statusModalTarget, setStatusModalTarget] = useState(null);
  const [imageDeleteTarget, setImageDeleteTarget] = useState(null);

  const loadProducts = useCallback(
    async (page = 1) => {
      setLoading(true);
      try {
        const res = await adminApi.listProducts({
          q: search.trim() || undefined,
          isActive: statusFilter || undefined,
          page,
          limit: 12,
        });
        setItems(res.items);
        setPagination(res.pagination);
      } catch (err) {
        notifyError(err.message);
      } finally {
        setLoading(false);
      }
    },
    [search, statusFilter, notifyError]
  );

  useEffect(() => {
    adminApi
      .listBrands()
      .then((res) => setBrands(res.items || []))
      .catch((err) => notifyError(err.message));
  }, [notifyError]);

  useEffect(() => {
    loadProducts(1);
  }, [loadProducts]);

  const openCreateModal = () => {
    setEditingId(null);
    setForm({ ...EMPTY_FORM, brandId: brands[0]?.id ? String(brands[0].id) : '' });
    setImages([]);
    setFormErrors({});
    setFormOpen(true);
  };

  const openEditModal = async (productId) => {
    try {
      const detail = await adminApi.getProduct(productId);
      setEditingId(productId);
      setForm({
        sku: detail.sku,
        slug: detail.slug,
        brandId: String(detail.brandId),
        model: detail.model,
        width: detail.width,
        profile: detail.profile,
        rimDiameter: detail.rimDiameter,
        loadIndex: detail.loadIndex,
        speedIndex: detail.speedIndex,
        construction: detail.construction,
        application: detail.application,
        descriptionEs: detail.descriptionEs,
        descriptionEn: detail.descriptionEn,
        compatibleVehiclesEs: detail.compatibleVehiclesEs || '',
        compatibleVehiclesEn: detail.compatibleVehiclesEn || '',
        price: String(detail.price),
        isFeatured: Boolean(detail.isFeatured),
        initialStock: detail.stock,
        minStock: detail.minStock,
      });
      setImages(detail.images || []);
      setFormErrors({});
      setFormOpen(true);
    } catch (err) {
      notifyError(err.message);
    }
  };

  const validateForm = () => {
    const errors = {};
    if (!form.sku.trim()) errors.sku = t('admin.products.form.requiredField');
    if (!form.slug.trim()) errors.slug = t('admin.products.form.requiredField');
    if (!form.brandId) errors.brandId = t('admin.products.form.requiredField');
    if (!form.model.trim()) errors.model = t('admin.products.form.requiredField');
    if (!form.descriptionEs.trim()) errors.descriptionEs = t('admin.products.form.requiredField');
    if (!form.descriptionEn.trim()) errors.descriptionEn = t('admin.products.form.requiredField');
    if (!(Number(form.price) > 0)) errors.price = t('admin.products.form.invalidPrice');
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    setSaving(true);
    try {
      const basePayload = {
        sku: form.sku.trim(),
        slug: form.slug.trim().toLowerCase(),
        brandId: Number(form.brandId),
        model: form.model.trim(),
        width: Number(form.width),
        profile: Number(form.profile),
        rimDiameter: Number(form.rimDiameter),
        loadIndex: form.loadIndex.trim(),
        speedIndex: form.speedIndex.trim().toUpperCase(),
        construction: form.construction.trim() || 'R',
        application: form.application.trim(),
        descriptionEs: form.descriptionEs.trim(),
        descriptionEn: form.descriptionEn.trim(),
        compatibleVehiclesEs: form.compatibleVehiclesEs.trim() || null,
        compatibleVehiclesEn: form.compatibleVehiclesEn.trim() || null,
        price: Number(form.price),
        isFeatured: Boolean(form.isFeatured),
      };

      if (editingId) {
        await adminApi.updateProduct(editingId, basePayload);
        notifySuccess(t('admin.products.form.updated'));
      } else {
        const created = await adminApi.createProduct({
          ...basePayload,
          initialStock: Number(form.initialStock || 0),
          minStock: Number(form.minStock || 4),
        });
        setEditingId(created.id);
        notifySuccess(t('admin.products.form.created'));
      }
      await loadProducts(pagination.page);
    } catch (err) {
      notifyError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleUploadImage = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !editingId) return;
    setUploading(true);
    try {
      const uploaded = await adminApi.uploadProductImage(editingId, file, {
        sortOrder: images.length,
      });
      setImages((prev) => [...prev, uploaded]);
      notifySuccess(t('admin.products.images.uploaded'));
      loadProducts(pagination.page);
    } catch (err) {
      notifyError(err.message);
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const confirmDeleteImage = async () => {
    if (!imageDeleteTarget || !editingId) return;
    try {
      await adminApi.deleteProductImage(editingId, imageDeleteTarget.id);
      setImages((prev) => prev.filter((img) => img.id !== imageDeleteTarget.id));
      notifySuccess(t('admin.products.images.deleted'));
      setImageDeleteTarget(null);
      loadProducts(pagination.page);
    } catch (err) {
      notifyError(err.message);
    }
  };

  const confirmToggleStatus = async () => {
    if (!statusModalTarget) return;
    try {
      await adminApi.toggleProductStatus(statusModalTarget.id, !statusModalTarget.isActive);
      notifySuccess(t('admin.products.statusModal.updated'));
      setStatusModalTarget(null);
      loadProducts(pagination.page);
    } catch (err) {
      notifyError(err.message);
    }
  };

  return (
    <div>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
        <h1 className="h3 mb-0">{t('admin.products.title')}</h1>
        <button type="button" className="btn btn-brand-accent" onClick={openCreateModal}>
          <i className="bi bi-plus-lg me-2" aria-hidden="true" />
          {t('admin.products.newProduct')}
        </button>
      </div>

      <div className="surface-card p-3 mb-3">
        <div className="row g-2">
          <div className="col-12 col-md-7">
            <input
              type="search"
              className="form-control"
              placeholder={t('admin.products.searchPlaceholder')}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="col-12 col-md-5">
            <select
              className="form-select"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label={t('admin.products.columns.status')}
            >
              <option value="">{t('admin.products.filterAll')}</option>
              <option value="true">{t('admin.products.filterActive')}</option>
              <option value="false">{t('admin.products.filterInactive')}</option>
            </select>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="py-5 text-center">
          <div className="spinner-border text-primary" role="status" />
        </div>
      ) : items.length === 0 ? (
        <div className="surface-card p-4 text-center" style={{ color: 'var(--text-muted)' }}>
          {t('admin.products.empty')}
        </div>
      ) : (
        <div className="table-responsive">
          <table className="table align-middle admin-table-cards mb-0">
            <thead>
              <tr>
                <th>{t('admin.products.columns.product')}</th>
                <th>{t('admin.products.columns.sku')}</th>
                <th>{t('admin.products.columns.size')}</th>
                <th>{t('admin.products.columns.price')}</th>
                <th>{t('admin.products.columns.stock')}</th>
                <th>{t('admin.products.columns.status')}</th>
                <th className="text-end">{t('common.actions')}</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id}>
                  <td data-label={t('admin.products.columns.product')}>
                    <div className="d-flex align-items-center gap-2">
                      {item.primaryImagePath && (
                        <img
                          src={item.primaryImagePath}
                          alt={item.model}
                          width="40"
                          height="40"
                          className="rounded object-fit-cover"
                        />
                      )}
                      <div>
                        <div className="fw-semibold">
                          {item.brand} {item.model}
                        </div>
                        <div className="text-sm" style={{ color: 'var(--text-muted)' }}>
                          {item.application}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td data-label={t('admin.products.columns.sku')}>
                    <code>{item.sku}</code>
                  </td>
                  <td data-label={t('admin.products.columns.size')}>{formatTireSize(item)}</td>
                  <td data-label={t('admin.products.columns.price')} className="price-value">
                    {formatPrice(item.price)}
                  </td>
                  <td data-label={t('admin.products.columns.stock')}>{item.stock}</td>
                  <td data-label={t('admin.products.columns.status')}>
                    <span
                      className={`badge ${item.isActive ? 'text-bg-success' : 'text-bg-secondary'}`}
                    >
                      {item.isActive ? t('common.active') : t('common.inactive')}
                    </span>
                  </td>
                  <td data-label={t('common.actions')} className="text-end">
                    <div className="d-inline-flex gap-2">
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-primary touch-target"
                        onClick={() => openEditModal(item.id)}
                      >
                        {t('common.edit')}
                      </button>
                      <button
                        type="button"
                        className={`btn btn-sm touch-target ${
                          item.isActive ? 'btn-outline-warning' : 'btn-outline-success'
                        }`}
                        onClick={() => setStatusModalTarget(item)}
                      >
                        {item.isActive
                          ? t('admin.products.statusModal.deactivateBtn')
                          : t('admin.products.statusModal.activateBtn')}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {pagination.totalPages > 1 && (
        <div className="d-flex justify-content-between align-items-center mt-3">
          <button
            type="button"
            className="btn btn-outline-secondary touch-target"
            disabled={pagination.page <= 1}
            onClick={() => loadProducts(pagination.page - 1)}
          >
            {t('common.previous')}
          </button>
          <span className="text-sm">
            {pagination.page} / {pagination.totalPages}
          </span>
          <button
            type="button"
            className="btn btn-outline-secondary touch-target"
            disabled={pagination.page >= pagination.totalPages}
            onClick={() => loadProducts(pagination.page + 1)}
          >
            {t('common.next')}
          </button>
        </div>
      )}

      {formOpen && (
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
                  {editingId ? t('admin.products.editProduct') : t('admin.products.newProduct')}
                </h2>
                <button
                  type="button"
                  className="btn-close"
                  aria-label={t('common.close')}
                  onClick={() => setFormOpen(false)}
                />
              </div>
              <form onSubmit={handleSave} noValidate>
                <div className="modal-body">
                  <div className="row g-3">
                    <div className="col-12 col-md-4">
                      <label className="form-label">{t('admin.products.form.sku')}</label>
                      <input
                        className={`form-control ${formErrors.sku ? 'is-invalid' : ''}`}
                        value={form.sku}
                        onChange={(e) => setForm({ ...form, sku: e.target.value })}
                      />
                      {formErrors.sku && <div className="invalid-feedback">{formErrors.sku}</div>}
                    </div>
                    <div className="col-12 col-md-4">
                      <label className="form-label">{t('admin.products.form.slug')}</label>
                      <input
                        className={`form-control ${formErrors.slug ? 'is-invalid' : ''}`}
                        value={form.slug}
                        onChange={(e) => setForm({ ...form, slug: e.target.value })}
                      />
                      {formErrors.slug && <div className="invalid-feedback">{formErrors.slug}</div>}
                    </div>
                    <div className="col-12 col-md-4">
                      <label className="form-label">{t('admin.products.form.brand')}</label>
                      <select
                        className={`form-select ${formErrors.brandId ? 'is-invalid' : ''}`}
                        value={form.brandId}
                        onChange={(e) => setForm({ ...form, brandId: e.target.value })}
                      >
                        <option value="">--</option>
                        {brands.map((b) => (
                          <option key={b.id} value={b.id}>
                            {b.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="col-12 col-md-6">
                      <label className="form-label">{t('admin.products.form.model')}</label>
                      <input
                        className={`form-control ${formErrors.model ? 'is-invalid' : ''}`}
                        value={form.model}
                        onChange={(e) => setForm({ ...form, model: e.target.value })}
                      />
                    </div>
                    <div className="col-12 col-md-6">
                      <label className="form-label">{t('admin.products.form.application')}</label>
                      <input
                        className="form-control"
                        value={form.application}
                        onChange={(e) => setForm({ ...form, application: e.target.value })}
                      />
                    </div>

                    <div className="col-4 col-md-2">
                      <label className="form-label">{t('admin.products.form.width')}</label>
                      <input
                        type="number"
                        className="form-control"
                        value={form.width}
                        onChange={(e) => setForm({ ...form, width: e.target.value })}
                      />
                    </div>
                    <div className="col-4 col-md-2">
                      <label className="form-label">{t('admin.products.form.profile')}</label>
                      <input
                        type="number"
                        className="form-control"
                        value={form.profile}
                        onChange={(e) => setForm({ ...form, profile: e.target.value })}
                      />
                    </div>
                    <div className="col-4 col-md-2">
                      <label className="form-label">{t('admin.products.form.rimDiameter')}</label>
                      <input
                        type="number"
                        className="form-control"
                        value={form.rimDiameter}
                        onChange={(e) => setForm({ ...form, rimDiameter: e.target.value })}
                      />
                    </div>
                    <div className="col-4 col-md-2">
                      <label className="form-label">{t('admin.products.form.loadIndex')}</label>
                      <input
                        className="form-control"
                        value={form.loadIndex}
                        onChange={(e) => setForm({ ...form, loadIndex: e.target.value })}
                      />
                    </div>
                    <div className="col-4 col-md-2">
                      <label className="form-label">{t('admin.products.form.speedIndex')}</label>
                      <input
                        className="form-control"
                        value={form.speedIndex}
                        onChange={(e) => setForm({ ...form, speedIndex: e.target.value })}
                      />
                    </div>
                    <div className="col-4 col-md-2">
                      <label className="form-label">{t('admin.products.form.construction')}</label>
                      <input
                        className="form-control"
                        value={form.construction}
                        onChange={(e) => setForm({ ...form, construction: e.target.value })}
                      />
                    </div>

                    <div className="col-12 col-md-4">
                      <label className="form-label">{t('admin.products.form.price')}</label>
                      <input
                        type="number"
                        step="0.01"
                        className={`form-control ${formErrors.price ? 'is-invalid' : ''}`}
                        value={form.price}
                        onChange={(e) => setForm({ ...form, price: e.target.value })}
                      />
                      {formErrors.price && (
                        <div className="invalid-feedback">{formErrors.price}</div>
                      )}
                    </div>

                    {!editingId && (
                      <>
                        <div className="col-6 col-md-4">
                          <label className="form-label">
                            {t('admin.products.form.initialStock')}
                          </label>
                          <input
                            type="number"
                            min="0"
                            className="form-control"
                            value={form.initialStock}
                            onChange={(e) => setForm({ ...form, initialStock: e.target.value })}
                          />
                        </div>
                        <div className="col-6 col-md-4">
                          <label className="form-label">{t('admin.products.form.minStock')}</label>
                          <input
                            type="number"
                            min="0"
                            className="form-control"
                            value={form.minStock}
                            onChange={(e) => setForm({ ...form, minStock: e.target.value })}
                          />
                        </div>
                      </>
                    )}

                    <div className="col-12">
                      <div className="form-check">
                        <input
                          id="prod-featured"
                          type="checkbox"
                          className="form-check-input"
                          checked={form.isFeatured}
                          onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })}
                        />
                        <label htmlFor="prod-featured" className="form-check-label">
                          {t('admin.products.form.isFeatured')}
                        </label>
                      </div>
                    </div>

                    <div className="col-12 col-md-6">
                      <label className="form-label">{t('admin.products.form.descriptionEs')}</label>
                      <textarea
                        rows="3"
                        className={`form-control ${formErrors.descriptionEs ? 'is-invalid' : ''}`}
                        value={form.descriptionEs}
                        onChange={(e) => setForm({ ...form, descriptionEs: e.target.value })}
                      />
                    </div>
                    <div className="col-12 col-md-6">
                      <label className="form-label">{t('admin.products.form.descriptionEn')}</label>
                      <textarea
                        rows="3"
                        className={`form-control ${formErrors.descriptionEn ? 'is-invalid' : ''}`}
                        value={form.descriptionEn}
                        onChange={(e) => setForm({ ...form, descriptionEn: e.target.value })}
                      />
                    </div>

                    <div className="col-12 col-md-6">
                      <label className="form-label">
                        {t('admin.products.form.compatibleVehiclesEs')}
                      </label>
                      <textarea
                        rows="2"
                        className="form-control"
                        value={form.compatibleVehiclesEs}
                        onChange={(e) => setForm({ ...form, compatibleVehiclesEs: e.target.value })}
                      />
                    </div>
                    <div className="col-12 col-md-6">
                      <label className="form-label">
                        {t('admin.products.form.compatibleVehiclesEn')}
                      </label>
                      <textarea
                        rows="2"
                        className="form-control"
                        value={form.compatibleVehiclesEn}
                        onChange={(e) => setForm({ ...form, compatibleVehiclesEn: e.target.value })}
                      />
                    </div>
                  </div>

                  {editingId && (
                    <div className="mt-4 pt-3 border-top">
                      <h3 className="h6 mb-1">{t('admin.products.images.title')}</h3>
                      <p className="text-sm mb-2" style={{ color: 'var(--text-muted)' }}>
                        {t('admin.products.images.hint')}
                      </p>
                      <div className="mb-3">
                        <label className="btn btn-outline-primary touch-target">
                          <i className="bi bi-upload me-2" aria-hidden="true" />
                          {uploading
                            ? t('admin.products.images.uploading')
                            : t('admin.products.images.uploadBtn')}
                          <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            className="d-none"
                            onChange={handleUploadImage}
                            disabled={uploading}
                          />
                        </label>
                      </div>

                      {images.length === 0 ? (
                        <p className="text-sm mb-0" style={{ color: 'var(--text-muted)' }}>
                          {t('admin.products.images.empty')}
                        </p>
                      ) : (
                        <div className="d-flex flex-wrap gap-3">
                          {images.map((img) => (
                            <div key={img.id} className="position-relative border rounded p-1">
                              <img
                                src={img.path}
                                alt={img.altEs}
                                width="96"
                                height="96"
                                className="rounded object-fit-cover d-block"
                              />
                              <button
                                type="button"
                                className="btn btn-sm btn-danger position-absolute top-0 end-0"
                                aria-label={t('common.delete')}
                                onClick={() => setImageDeleteTarget(img)}
                              >
                                <i className="bi bi-trash" aria-hidden="true" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
                <div className="modal-footer">
                  <button
                    type="button"
                    className="btn btn-outline-secondary touch-target"
                    onClick={() => setFormOpen(false)}
                  >
                    {t('common.close')}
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

      <ConfirmModal
        open={Boolean(statusModalTarget)}
        title={
          statusModalTarget?.isActive
            ? t('admin.products.statusModal.deactivateTitle')
            : t('admin.products.statusModal.activateTitle')
        }
        message={
          statusModalTarget?.isActive
            ? t('admin.products.statusModal.deactivateMessage')
            : t('admin.products.statusModal.activateMessage')
        }
        confirmLabel={
          statusModalTarget?.isActive
            ? t('admin.products.statusModal.deactivateBtn')
            : t('admin.products.statusModal.activateBtn')
        }
        cancelLabel={t('common.cancel')}
        confirmVariant={statusModalTarget?.isActive ? 'warning' : 'success'}
        onConfirm={confirmToggleStatus}
        onCancel={() => setStatusModalTarget(null)}
      />

      <ConfirmModal
        open={Boolean(imageDeleteTarget)}
        title={t('admin.products.images.deleteConfirmTitle')}
        message={t('admin.products.images.deleteConfirmMessage')}
        confirmLabel={t('common.delete')}
        cancelLabel={t('common.cancel')}
        confirmVariant="danger"
        onConfirm={confirmDeleteImage}
        onCancel={() => setImageDeleteTarget(null)}
      />
    </div>
  );
}
