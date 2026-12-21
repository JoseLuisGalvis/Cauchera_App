import { useTranslation } from 'react-i18next';

export function Filters({
  options,
  values,
  onChange,
  onClear,
  totalResults,
  isMobileOffcanvas = false,
  onCloseMobile,
}) {
  const { t } = useTranslation();

  const handleField = (field, rawValue) => {
    const next = { ...values, [field]: rawValue };
    if (field === 'brand') {
      next.model = '';
    }
    if (field === 'width') {
      next.profile = '';
      next.rim = '';
    }
    if (field === 'profile') {
      next.rim = '';
    }
    onChange(next);
  };

  return (
    <div className="d-flex flex-column gap-3">
      <div>
        <label htmlFor="filter-brand" className="form-label text-sm fw-semibold mb-1">
          {t('catalog.brand')}
        </label>
        <select
          id="filter-brand"
          className="form-select"
          value={values.brand}
          onChange={(e) => handleField('brand', e.target.value)}
        >
          <option value="">{t('catalog.all')}</option>
          {(options.brands || []).map((b) => (
            <option key={b} value={b}>
              {b}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="filter-model" className="form-label text-sm fw-semibold mb-1">
          {t('catalog.model')}
        </label>
        <select
          id="filter-model"
          className="form-select"
          value={values.model}
          onChange={(e) => handleField('model', e.target.value)}
        >
          <option value="">{t('catalog.all')}</option>
          {(options.models || []).map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="filter-width" className="form-label text-sm fw-semibold mb-1">
          {t('catalog.width')}
        </label>
        <select
          id="filter-width"
          className="form-select"
          value={values.width}
          onChange={(e) => handleField('width', e.target.value)}
        >
          <option value="">{t('catalog.all')}</option>
          {(options.widths || []).map((w) => (
            <option key={w} value={w}>
              {w}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="filter-profile" className="form-label text-sm fw-semibold mb-1">
          {t('catalog.profile')}
        </label>
        <select
          id="filter-profile"
          className="form-select"
          value={values.profile}
          onChange={(e) => handleField('profile', e.target.value)}
        >
          <option value="">{t('catalog.all')}</option>
          {(options.profiles || []).map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="filter-rim" className="form-label text-sm fw-semibold mb-1">
          {t('catalog.rim')}
        </label>
        <select
          id="filter-rim"
          className="form-select"
          value={values.rim}
          onChange={(e) => handleField('rim', e.target.value)}
        >
          <option value="">{t('catalog.all')}</option>
          {(options.rims || []).map((r) => (
            <option key={r} value={r}>
              R{r}
            </option>
          ))}
        </select>
      </div>

      <div className="form-check">
        <input
          id={isMobileOffcanvas ? 'filter-instock-mobile' : 'filter-instock'}
          type="checkbox"
          className="form-check-input"
          checked={values.inStock}
          onChange={(e) => handleField('inStock', e.target.checked)}
        />
        <label
          htmlFor={isMobileOffcanvas ? 'filter-instock-mobile' : 'filter-instock'}
          className="form-check-label"
        >
          {t('catalog.inStockOnly')}
        </label>
      </div>

      <div className="d-flex flex-column gap-2 pt-2">
        {isMobileOffcanvas && (
          <button type="button" className="btn btn-brand-accent w-100" onClick={onCloseMobile}>
            {t('catalog.viewResults', { count: totalResults })}
          </button>
        )}
        <button
          type="button"
          className="btn btn-outline-secondary touch-target w-100"
          onClick={onClear}
        >
          {t('catalog.clearFilters')}
        </button>
      </div>
    </div>
  );
}
