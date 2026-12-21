import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { adminApi } from '../../services/admin.api.js';
import { useToast } from '../../context/ToastContext.jsx';

export default function AdminSettings() {
  const { t } = useTranslation();
  const { notifySuccess, notifyError } = useToast();

  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    adminApi
      .getSettings()
      .then((data) => setForm(data))
      .catch((err) => notifyError(err.message));
  }, [notifyError]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await adminApi.updateSettings({
        ...form,
        maxUnitsPerOrder: Number(form.maxUnitsPerOrder),
      });
      setForm(updated);
      notifySuccess(t('admin.settings.saved'));
    } catch (err) {
      notifyError(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (!form) {
    return (
      <div className="py-5 text-center">
        <div className="spinner-border text-primary" role="status" />
      </div>
    );
  }

  const textFields = [
    ['tradeName', 'text'],
    ['legalName', 'text'],
    ['cuit', 'text'],
    ['address', 'text'],
    ['mapsUrl', 'url'],
    ['pickupHoursEs', 'text'],
    ['pickupHoursEn', 'text'],
    ['phone', 'tel'],
    ['whatsapp', 'tel'],
    ['contactEmail', 'email'],
    ['instagramUrl', 'url'],
    ['facebookUrl', 'url'],
  ];

  return (
    <div>
      <div className="mb-4">
        <h1 className="h3 mb-1">{t('admin.settings.title')}</h1>
        <p className="text-sm mb-0" style={{ color: 'var(--text-muted)' }}>
          {t('admin.settings.subtitle')}
        </p>
      </div>

      <form onSubmit={handleSubmit} className="surface-card p-3 p-md-4">
        <div className="row g-3">
          {textFields.map(([field, type]) => (
            <div key={field} className="col-12 col-md-6">
              <label htmlFor={`setting-${field}`} className="form-label">
                {t(`admin.settings.${field}`)}
              </label>
              <input
                id={`setting-${field}`}
                type={type}
                className="form-control"
                value={form[field] || ''}
                onChange={(e) => setForm({ ...form, [field]: e.target.value })}
                required
              />
            </div>
          ))}

          <div className="col-12 col-md-6">
            <label htmlFor="setting-maxUnits" className="form-label">
              {t('admin.settings.maxUnitsPerOrder')}
            </label>
            <input
              id="setting-maxUnits"
              type="number"
              min="1"
              max="50"
              className="form-control"
              value={form.maxUnitsPerOrder}
              onChange={(e) => setForm({ ...form, maxUnitsPerOrder: e.target.value })}
              required
            />
          </div>

          <div className="col-12">
            <div className="form-check">
              <input
                id="setting-demoMode"
                type="checkbox"
                className="form-check-input"
                checked={Boolean(form.demoMode)}
                onChange={(e) => setForm({ ...form, demoMode: e.target.checked })}
              />
              <label htmlFor="setting-demoMode" className="form-check-label">
                {t('admin.settings.demoMode')}
              </label>
            </div>
          </div>
        </div>

        <div className="mt-4">
          <button type="submit" className="btn btn-brand-accent px-4" disabled={saving}>
            {saving ? t('common.saving') : t('common.save')}
          </button>
        </div>
      </form>
    </div>
  );
}
