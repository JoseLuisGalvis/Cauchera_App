import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { productsApi } from '../services/products.api.js';
import { usePageMeta } from '../hooks/usePageMeta.js';
import { ProductCard } from '../components/ProductCard.jsx';
import { ProductCardSkeleton } from '../components/ProductCardSkeleton.jsx';
import { Filters } from '../components/Filters.jsx';
import { ErrorState } from '../components/ErrorState.jsx';

export function Products() {
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();

  usePageMeta({
    title: t('catalog.seoTitle'),
    description: t('catalog.seoDescription'),
  });

  const filters = useMemo(
    () => ({
      q: searchParams.get('q') || '',
      brand: searchParams.get('brand') || '',
      model: searchParams.get('model') || '',
      width: searchParams.get('width') || '',
      profile: searchParams.get('profile') || '',
      rim: searchParams.get('rim') || '',
      inStock: searchParams.get('inStock') === 'true',
      sort: searchParams.get('sort') || 'newest',
      page: Number(searchParams.get('page') || 1),
    }),
    [searchParams]
  );

  const [searchInput, setSearchInput] = useState(filters.q);
  const [filterOptions, setFilterOptions] = useState({
    brands: [],
    models: [],
    widths: [],
    profiles: [],
    rims: [],
  });
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  useEffect(() => {
    setSearchInput(filters.q);
  }, [filters.q]);

  const updateUrlParams = useCallback(
    (nextValues, resetPage = true) => {
      const next = new URLSearchParams();
      const merged = { ...filters, ...nextValues };
      if (resetPage) merged.page = 1;

      if (merged.q) next.set('q', merged.q);
      if (merged.brand) next.set('brand', merged.brand);
      if (merged.model) next.set('model', merged.model);
      if (merged.width) next.set('width', String(merged.width));
      if (merged.profile) next.set('profile', String(merged.profile));
      if (merged.rim) next.set('rim', String(merged.rim));
      if (merged.inStock) next.set('inStock', 'true');
      if (merged.sort && merged.sort !== 'newest') next.set('sort', merged.sort);
      if (merged.page > 1) next.set('page', String(merged.page));

      setSearchParams(next);
    },
    [filters, setSearchParams]
  );

  const loadProducts = useCallback(() => {
    setLoading(true);
    setError('');
    productsApi
      .list({
        q: filters.q || undefined,
        brand: filters.brand || undefined,
        model: filters.model || undefined,
        width: filters.width || undefined,
        profile: filters.profile || undefined,
        rim: filters.rim || undefined,
        inStock: filters.inStock ? 'true' : undefined,
        sort: filters.sort,
        page: filters.page,
        limit: 12,
      })
      .then((res) => {
        setItems(res.items || []);
        setPagination(res.pagination || { page: 1, totalPages: 1, total: 0 });
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [filters]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  useEffect(() => {
    productsApi
      .getFilters({
        brand: filters.brand || undefined,
        width: filters.width || undefined,
        profile: filters.profile || undefined,
      })
      .then((data) => setFilterOptions(data))
      .catch(() => {});
  }, [filters.brand, filters.width, filters.profile]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    updateUrlParams({ q: searchInput.trim() });
  };

  const handleClearFilters = () => {
    setSearchInput('');
    setSearchParams(new URLSearchParams());
    setMobileFiltersOpen(false);
  };

  const activeFilterCount = [
    filters.brand,
    filters.model,
    filters.width,
    filters.profile,
    filters.rim,
    filters.inStock ? '1' : '',
  ].filter(Boolean).length;

  return (
    <div className="container">
      <div className="d-flex flex-column flex-lg-row justify-content-between align-items-lg-center gap-3 mb-4">
        <h1 className="h2 mb-0">{t('catalog.title')}</h1>

        <form
          onSubmit={handleSearchSubmit}
          className="d-flex gap-2 flex-grow-1"
          style={{ maxWidth: '520px' }}
        >
          <input
            type="search"
            className="form-control"
            placeholder={t('catalog.searchPlaceholder')}
            aria-label={t('catalog.searchBtn')}
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
          <button type="submit" className="btn btn-brand-accent px-3">
            <i className="bi bi-search" aria-hidden="true" />
            <span className="visually-hidden">{t('catalog.searchBtn')}</span>
          </button>
        </form>
      </div>

      <div className="row g-4">
        {/* Desktop Sidebar Filters (>= 992px) */}
        <aside className="col-lg-3 d-none d-lg-block">
          <div className="surface-card p-3 sticky-top" style={{ top: '112px' }}>
            <h2 className="h6 fw-bold mb-3">{t('catalog.filtersTitle')}</h2>
            <Filters
              options={filterOptions}
              values={filters}
              onChange={(next) => updateUrlParams(next)}
              onClear={handleClearFilters}
              totalResults={pagination.total}
            />
          </div>
        </aside>

        {/* Main Grid */}
        <div className="col-12 col-lg-9">
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
            <div className="d-flex align-items-center gap-2">
              <button
                type="button"
                className="btn btn-outline-secondary d-lg-none touch-target"
                onClick={() => setMobileFiltersOpen(true)}
              >
                <i className="bi bi-sliders me-2" aria-hidden="true" />
                {t('catalog.filtersBtn')}
                {activeFilterCount > 0 && (
                  <span className="badge text-bg-warning ms-2">{activeFilterCount}</span>
                )}
              </button>

              <span className="text-sm" style={{ color: 'var(--text-muted)' }}>
                {pagination.total === 1
                  ? t('catalog.resultsCountSingle')
                  : t('catalog.resultsCount', { count: pagination.total })}
              </span>
            </div>

            <div className="d-flex align-items-center gap-2">
              <label
                htmlFor="catalog-sort"
                className="text-sm mb-0"
                style={{ color: 'var(--text-muted)' }}
              >
                {t('catalog.sortLabel')}
              </label>
              <select
                id="catalog-sort"
                className="form-select form-select-sm"
                style={{ width: 'auto', minHeight: '44px' }}
                value={filters.sort}
                onChange={(e) => updateUrlParams({ sort: e.target.value })}
              >
                <option value="newest">{t('catalog.sortNewest')}</option>
                <option value="price_asc">{t('catalog.sortPriceAsc')}</option>
                <option value="price_desc">{t('catalog.sortPriceDesc')}</option>
              </select>
            </div>
          </div>

          {error ? (
            <ErrorState message={error} onRetry={loadProducts} />
          ) : loading ? (
            <div className="row row-cols-1 row-cols-sm-2 row-cols-lg-4 g-3">
              {Array.from({ length: 8 }).map((_, idx) => (
                <div key={idx} className="col">
                  <ProductCardSkeleton />
                </div>
              ))}
            </div>
          ) : items.length === 0 ? (
            <div className="surface-card p-5 text-center">
              <i className="bi bi-search fs-1 opacity-50 d-block mb-2" aria-hidden="true" />
              <h2 className="h5 mb-2">{t('catalog.emptyTitle')}</h2>
              <p className="text-sm mb-3" style={{ color: 'var(--text-muted)' }}>
                {t('catalog.emptySubtitle')}
              </p>
              <button
                type="button"
                className="btn btn-brand-accent px-4"
                onClick={handleClearFilters}
              >
                {t('catalog.clearFilters')}
              </button>
            </div>
          ) : (
            <>
              <div className="row row-cols-1 row-cols-sm-2 row-cols-lg-4 g-3">
                {items.map((product) => (
                  <div key={product.id} className="col">
                    <ProductCard product={product} />
                  </div>
                ))}
              </div>

              {pagination.totalPages > 1 && (
                <nav
                  className="d-flex justify-content-center align-items-center gap-3 mt-4"
                  aria-label="Pagination"
                >
                  <button
                    type="button"
                    className="btn btn-outline-secondary touch-target"
                    disabled={pagination.page <= 1}
                    onClick={() => updateUrlParams({ page: pagination.page - 1 }, false)}
                  >
                    {t('common.previous')}
                  </button>
                  <span className="text-sm fw-semibold">
                    {pagination.page} / {pagination.totalPages}
                  </span>
                  <button
                    type="button"
                    className="btn btn-outline-secondary touch-target"
                    disabled={pagination.page >= pagination.totalPages}
                    onClick={() => updateUrlParams({ page: pagination.page + 1 }, false)}
                  >
                    {t('common.next')}
                  </button>
                </nav>
              )}
            </>
          )}
        </div>
      </div>

      {/* Mobile Filters Offcanvas (< 992px) */}
      {mobileFiltersOpen && (
        <div
          className="offcanvas offcanvas-start show d-lg-none"
          tabIndex="-1"
          role="dialog"
          aria-modal="true"
          style={{ visibility: 'visible', backgroundColor: 'var(--surface)' }}
        >
          <div className="offcanvas-header border-bottom">
            <h2 className="offcanvas-title h5 mb-0">{t('catalog.filtersTitle')}</h2>
            <button
              type="button"
              className="btn-close"
              aria-label={t('common.close')}
              onClick={() => setMobileFiltersOpen(false)}
            />
          </div>
          <div className="offcanvas-body">
            <Filters
              options={filterOptions}
              values={filters}
              onChange={(next) => updateUrlParams(next)}
              onClear={handleClearFilters}
              totalResults={pagination.total}
              isMobileOffcanvas
              onCloseMobile={() => setMobileFiltersOpen(false)}
            />
          </div>
        </div>
      )}
    </div>
  );
}
