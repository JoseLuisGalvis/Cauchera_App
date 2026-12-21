import { useTranslation } from 'react-i18next';

export function ErrorState({ message, onRetry }) {
  const { t } = useTranslation();
  return (
    <div className="surface-card p-4 p-md-5 text-center my-4" role="alert">
      <i className="bi bi-exclamation-circle fs-1 text-danger d-block mb-2" aria-hidden="true" />
      <h2 className="h5 mb-2">{t('common.errorTitle')}</h2>
      <p className="mb-3" style={{ color: 'var(--text-muted)' }}>
        {message || t('common.errorGeneric')}
      </p>
      {onRetry && (
        <button type="button" className="btn btn-brand-accent px-4" onClick={onRetry}>
          <i className="bi bi-arrow-clockwise me-2" aria-hidden="true" />
          {t('common.retry')}
        </button>
      )}
    </div>
  );
}
