import { useTranslation } from 'react-i18next';

export function QuantitySelector({ value, max, min = 1, onChange, disabled = false }) {
  const { t } = useTranslation();
  const safeMax = Math.max(min, max || min);

  return (
    <div
      className="input-group"
      style={{ maxWidth: '140px' }}
      aria-label={t('productDetail.quantity')}
    >
      <button
        type="button"
        className="btn btn-outline-secondary touch-target"
        disabled={disabled || value <= min}
        onClick={() => onChange(Math.max(min, value - 1))}
        aria-label="-"
      >
        <i className="bi bi-dash" aria-hidden="true" />
      </button>
      <input
        type="text"
        inputMode="numeric"
        readOnly
        className="form-control text-center fw-bold"
        value={value}
        aria-label={t('productDetail.quantity')}
      />
      <button
        type="button"
        className="btn btn-outline-secondary touch-target"
        disabled={disabled || value >= safeMax}
        onClick={() => onChange(Math.min(safeMax, value + 1))}
        aria-label="+"
      >
        <i className="bi bi-plus" aria-hidden="true" />
      </button>
    </div>
  );
}
