import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

const STORAGE_KEY = 'mi_caucho_cookies_ack';

function isAlreadyAcknowledged() {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export function CookieBanner() {
  const { t } = useTranslation();
  const [visible, setVisible] = useState(() => !isAlreadyAcknowledged());

  if (!visible) return null;

  const handleAck = () => {
    try {
      window.localStorage.setItem(STORAGE_KEY, '1');
    } catch {
      // Ignore storage failures in restricted contexts
    }
    setVisible(false);
  };

  return (
    <aside
      role="region"
      aria-label={t('cookiesBanner.ariaLabel')}
      className="position-fixed bottom-0 start-0 end-0 border-top shadow-lg py-3 px-3"
      style={{
        backgroundColor: 'var(--surface)',
        zIndex: 1045,
      }}
    >
      <div className="container d-flex flex-column flex-md-row align-items-start align-items-md-center justify-content-between gap-3">
        <p className="text-sm mb-0">
          <i className="bi bi-shield-check me-2 text-warning" aria-hidden="true" />
          {t('cookiesBanner.message')}{' '}
          <Link to="/cookies" className="fw-semibold">
            {t('cookiesBanner.learnMore')}
          </Link>
          .
        </p>
        <button
          type="button"
          className="btn btn-brand-accent btn-sm touch-target flex-shrink-0"
          onClick={handleAck}
        >
          {t('cookiesBanner.accept')}
        </button>
      </div>
    </aside>
  );
}
