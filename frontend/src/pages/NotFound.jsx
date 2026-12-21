import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

export function NotFound() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');

  const handleSearch = (e) => {
    e.preventDefault();
    const trimmed = query.trim();
    navigate(trimmed ? `/productos?q=${encodeURIComponent(trimmed)}` : '/productos');
  };

  return (
    <div className="container py-5 text-center">
      <div className="surface-card p-4 p-md-5 mx-auto" style={{ maxWidth: '560px' }}>
        <p className="display-4 fw-bold mb-2">404</p>
        <h1 className="h3 mb-3">{t('notFound.title')}</h1>
        <p className="mb-4" style={{ color: 'var(--text-muted)' }}>
          {t('notFound.description')}
        </p>

        <form onSubmit={handleSearch} className="d-flex gap-2 mb-4">
          <input
            type="search"
            className="form-control"
            placeholder={t('notFound.searchPlaceholder')}
            aria-label={t('common.search')}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <button type="submit" className="btn btn-brand-accent px-3">
            {t('common.search')}
          </button>
        </form>

        <Link to="/" className="btn btn-outline-secondary touch-target px-4">
          {t('notFound.backHome')}
        </Link>
      </div>
    </div>
  );
}
