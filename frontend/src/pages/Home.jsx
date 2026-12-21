import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import AOS from 'aos';
import 'aos/dist/aos.css';
import { productsApi } from '../services/products.api.js';
import { usePageMeta } from '../hooks/usePageMeta.js';
import { ProductCard } from '../components/ProductCard.jsx';
import { ProductCardSkeleton } from '../components/ProductCardSkeleton.jsx';
import { ErrorState } from '../components/ErrorState.jsx';

export function Home() {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const [featured, setFeatured] = useState([]);
  const [loadingFeatured, setLoadingFeatured] = useState(true);
  const [featuredError, setFeaturedError] = useState('');

  const [sizeOptions, setSizeOptions] = useState({ widths: [], profiles: [], rims: [] });
  const [quickWidth, setQuickWidth] = useState('');
  const [quickProfile, setQuickProfile] = useState('');
  const [quickRim, setQuickRim] = useState('');

  usePageMeta({
    title: t('home.seoTitle'),
    description: t('home.seoDescription'),
    ogImage: '/images/hero-shop.webp',
  });

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (!prefersReduced) {
      AOS.init({ once: true, duration: 400, disable: () => prefersReduced });
    }
  }, []);

  const loadFeatured = () => {
    setLoadingFeatured(true);
    setFeaturedError('');
    productsApi
      .list({ featured: true, limit: 4 })
      .then((res) => setFeatured(res.items || []))
      .catch((err) => setFeaturedError(err.message))
      .finally(() => setLoadingFeatured(false));
  };

  useEffect(() => {
    loadFeatured();
  }, []);

  useEffect(() => {
    productsApi
      .getFilters({
        width: quickWidth || undefined,
        profile: quickProfile || undefined,
      })
      .then((data) => setSizeOptions(data))
      .catch(() => {});
  }, [quickWidth, quickProfile]);

  const handleQuickSearch = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (quickWidth) params.set('width', quickWidth);
    if (quickProfile) params.set('profile', quickProfile);
    if (quickRim) params.set('rim', quickRim);
    const qs = params.toString();
    navigate(`/productos${qs ? `?${qs}` : ''}`);
  };

  const benefits = [
    { icon: 'bi-shield-check', titleKey: 'home.benefits.mpTitle', descKey: 'home.benefits.mpDesc' },
    { icon: 'bi-shop', titleKey: 'home.benefits.pickupTitle', descKey: 'home.benefits.pickupDesc' },
    {
      icon: 'bi-box-seam',
      titleKey: 'home.benefits.stockTitle',
      descKey: 'home.benefits.stockDesc',
    },
  ];

  return (
    <div className="container">
      {/* Hero */}
      <section className="hero-section p-4 p-md-5 mb-4">
        <img
          src="/images/hero-shop.webp"
          srcSet="/images/hero-shop-sm.webp 640w, /images/hero-shop.webp 1280w"
          sizes="(max-width: 768px) 100vw, 1280px"
          alt={t('brand.name')}
          width="1280"
          height="560"
          fetchPriority="high"
          className="hero-bg-img"
        />
        <div className="hero-content py-3 py-md-4" style={{ maxWidth: '640px' }}>
          <h1 className="display-6 fw-bold text-white mb-3">{t('home.heroTitle')}</h1>
          <p className="lead text-light opacity-90 mb-4">{t('home.heroSubtitle')}</p>
          <Link to="/productos" className="btn btn-brand-accent btn-lg px-4">
            {t('home.ctaProducts')}
            <i className="bi bi-arrow-right ms-2" aria-hidden="true" />
          </Link>
        </div>
      </section>

      {/* Quick size finder */}
      <section
        className="surface-card p-3 p-md-4 mb-5 shadow-sm"
        aria-labelledby="quick-search-heading"
        data-aos="fade-up"
      >
        <h2 id="quick-search-heading" className="h5 mb-3">
          <i className="bi bi-search me-2" aria-hidden="true" />
          {t('home.quickSearchTitle')}
        </h2>
        <form onSubmit={handleQuickSearch} className="row g-3 align-items-end">
          <div className="col-12 col-sm-4 col-lg-3">
            <label htmlFor="qs-width" className="form-label text-sm fw-semibold mb-1">
              {t('home.quickSearchWidth')}
            </label>
            <select
              id="qs-width"
              className="form-select"
              value={quickWidth}
              onChange={(e) => {
                setQuickWidth(e.target.value);
                setQuickProfile('');
                setQuickRim('');
              }}
            >
              <option value="">{t('home.quickSearchAny')}</option>
              {(sizeOptions.widths || []).map((w) => (
                <option key={w} value={w}>
                  {w} mm
                </option>
              ))}
            </select>
          </div>

          <div className="col-12 col-sm-4 col-lg-3">
            <label htmlFor="qs-profile" className="form-label text-sm fw-semibold mb-1">
              {t('home.quickSearchProfile')}
            </label>
            <select
              id="qs-profile"
              className="form-select"
              value={quickProfile}
              onChange={(e) => {
                setQuickProfile(e.target.value);
                setQuickRim('');
              }}
            >
              <option value="">{t('home.quickSearchAny')}</option>
              {(sizeOptions.profiles || []).map((p) => (
                <option key={p} value={p}>
                  {p} %
                </option>
              ))}
            </select>
          </div>

          <div className="col-12 col-sm-4 col-lg-3">
            <label htmlFor="qs-rim" className="form-label text-sm fw-semibold mb-1">
              {t('home.quickSearchRim')}
            </label>
            <select
              id="qs-rim"
              className="form-select"
              value={quickRim}
              onChange={(e) => setQuickRim(e.target.value)}
            >
              <option value="">{t('home.quickSearchAny')}</option>
              {(sizeOptions.rims || []).map((r) => (
                <option key={r} value={r}>
                  R{r}&quot;
                </option>
              ))}
            </select>
          </div>

          <div className="col-12 col-lg-3">
            <button type="submit" className="btn btn-brand-accent w-100">
              {t('home.quickSearchBtn')}
            </button>
          </div>
        </form>
      </section>

      {/* Benefits */}
      <section className="row g-3 mb-5" data-aos="fade-up">
        {benefits.map((b) => (
          <div key={b.titleKey} className="col-12 col-md-4">
            <div className="surface-card p-4 h-100">
              <i
                className={`bi ${b.icon} fs-2 mb-2 d-inline-block`}
                style={{ color: 'var(--brand-accent)' }}
                aria-hidden="true"
              />
              <h2 className="h5 mb-2">{t(b.titleKey)}</h2>
              <p className="text-sm mb-0" style={{ color: 'var(--text-muted)' }}>
                {t(b.descKey)}
              </p>
            </div>
          </div>
        ))}
      </section>

      {/* Featured products */}
      <section className="mb-4" data-aos="fade-up">
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
          <h2 className="h4 mb-0">{t('home.featuredTitle')}</h2>
          <Link to="/productos" className="btn btn-outline-secondary btn-sm touch-target px-3">
            {t('home.viewAll')}
            <i className="bi bi-arrow-right ms-1" aria-hidden="true" />
          </Link>
        </div>

        {featuredError ? (
          <ErrorState message={featuredError} onRetry={loadFeatured} />
        ) : (
          <div className="row row-cols-1 row-cols-sm-2 row-cols-lg-4 g-3">
            {loadingFeatured
              ? Array.from({ length: 4 }).map((_, idx) => (
                  <div key={idx} className="col">
                    <ProductCardSkeleton />
                  </div>
                ))
              : featured.map((product) => (
                  <div key={product.id} className="col">
                    <ProductCard product={product} />
                  </div>
                ))}
          </div>
        )}
      </section>

      {/* Consumer protection / Withdrawal button visible from Home (Res. 424/2020) */}
      <section className="surface-card p-3 p-md-4 d-flex flex-column flex-md-row align-items-start align-items-md-center justify-content-between gap-3">
        <div>
          <h2 className="h6 fw-bold mb-1">{t('home.withdrawalTitle')}</h2>
          <p className="text-sm mb-0" style={{ color: 'var(--text-muted)' }}>
            {t('home.withdrawalDesc')}
          </p>
        </div>
        <Link
          to="/arrepentimiento"
          className="btn btn-outline-secondary btn-sm touch-target flex-shrink-0"
        >
          <i className="bi bi-arrow-counterclockwise me-1" aria-hidden="true" />
          {t('footer.withdrawalButton')}
        </Link>
      </section>
    </div>
  );
}
