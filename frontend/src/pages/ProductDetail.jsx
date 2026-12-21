import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { productsApi } from '../services/products.api.js';
import { ApiError } from '../services/apiClient.js';
import { usePublicSettings } from '../hooks/usePublicSettings.js';
import { usePageMeta } from '../hooks/usePageMeta.js';
import { useToast } from '../context/ToastContext.jsx';
import { useCart } from '../hooks/useCart.js';
import { formatPrice } from '../utils/formatPrice.js';
import { formatTireSize } from '../utils/formatTireSize.js';
import { getLoadIndexKg, getSpeedIndexKmh } from '../utils/tireIndexes.js';
import { QuantitySelector } from '../components/QuantitySelector.jsx';
import { ErrorState } from '../components/ErrorState.jsx';
import { NotFound } from './NotFound.jsx';

const AVAILABILITY_BADGE = {
  IN_STOCK: 'text-bg-success',
  LOW_STOCK: 'text-bg-warning',
  OUT_OF_STOCK: 'text-bg-secondary',
};

export function ProductDetail() {
  const { slug } = useParams();
  const { t, i18n } = useTranslation();
  const settings = usePublicSettings();
  const { notifySuccess } = useToast();
  const { addItem, openCart } = useCart();

  const [product, setProduct] = useState(null);
  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState('');

  const lang = (i18n.resolvedLanguage || i18n.language || 'es').slice(0, 2);

  const loadProduct = useCallback(() => {
    setLoading(true);
    setNotFound(false);
    setError('');
    productsApi
      .getBySlug(slug)
      .then((data) => {
        setProduct(data);
        setSelectedImageIdx(0);
        setQuantity(1);
      })
      .catch((err) => {
        if (err instanceof ApiError && err.status === 404) {
          setNotFound(true);
        } else {
          setError(err.message);
        }
      })
      .finally(() => setLoading(false));
  }, [slug]);

  useEffect(() => {
    loadProduct();
  }, [loadProduct]);

  const sizeLabel = product ? formatTireSize(product) : '';
  const description = product
    ? lang === 'en'
      ? product.descriptionEn
      : product.descriptionEs
    : '';
  const compatibleVehicles = product
    ? lang === 'en'
      ? product.compatibleVehiclesEn
      : product.compatibleVehiclesEs
    : null;

  const jsonLd = useMemo(() => {
    if (!product) return null;
    return {
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: `${product.brand} ${product.model} ${sizeLabel}`,
      sku: product.sku,
      brand: { '@type': 'Brand', name: product.brand },
      description,
      image: product.primaryImage?.path || '/images/tire-placeholder.webp',
      offers: {
        '@type': 'Offer',
        priceCurrency: 'ARS',
        price: product.price,
        availability:
          product.stock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
      },
    };
  }, [product, sizeLabel, description]);

  usePageMeta({
    title: product ? `${product.brand} ${product.model} ${sizeLabel} — Mi Caucho` : 'Mi Caucho',
    description,
    ogImage: product?.primaryImage?.path || '/images/tire-placeholder.webp',
    jsonLd,
  });

  if (loading) {
    return (
      <div
        className="container py-5 d-flex align-items-center justify-content-center"
        style={{ minHeight: '85vh' }}
      >
        <div className="spinner-border text-primary" role="status" />
      </div>
    );
  }

  if (notFound) {
    return <NotFound />;
  }

  if (error || !product) {
    return (
      <div className="container">
        <ErrorState message={error} onRetry={loadProduct} />
      </div>
    );
  }

  const gallery =
    product.images && product.images.length > 0
      ? product.images
      : [
          {
            id: 0,
            path: '/images/tire-placeholder.webp',
            altEs: `${product.brand} ${product.model} ${sizeLabel}`,
            altEn: `${product.brand} ${product.model} ${sizeLabel}`,
          },
        ];

  const activeImage = gallery[selectedImageIdx] || gallery[0];
  const maxOrderQty = Math.min(product.stock, settings?.maxUnitsPerOrder || 8);
  const outOfStock = product.stock <= 0;

  const whatsappDigits = (settings?.whatsapp || '5491100000000').replace(/\D/g, '');
  const whatsappText = encodeURIComponent(
    t('productDetail.whatsappMessage', {
      model: `${product.brand} ${product.model}`,
      size: sizeLabel,
    })
  );
  const phone = settings?.phone || '011 0000-0000';
  const pickupHours =
    lang === 'en'
      ? settings?.pickupHoursEn || 'Monday to Friday 8 AM–7 PM · Saturdays 8 AM–1 PM (demo)'
      : settings?.pickupHoursEs || 'Lunes a viernes 8 a 19 h · Sábados 8 a 13 h (demo)';

  const specRows = [
    product.width ? [t('productDetail.specs.width'), `${product.width} mm`] : null,
    product.profile ? [t('productDetail.specs.profile'), `${product.profile} %`] : null,
    product.rimDiameter ? [t('productDetail.specs.rimDiameter'), `R${product.rimDiameter}"`] : null,
    product.loadIndex ? [t('productDetail.specs.loadIndex'), product.loadIndex] : null,
    product.speedIndex ? [t('productDetail.specs.speedIndex'), product.speedIndex] : null,
    product.construction
      ? [
          t('productDetail.specs.construction'),
          product.construction === 'R'
            ? t('productDetail.specs.constructionRadial')
            : product.construction,
        ]
      : null,
    product.application ? [t('productDetail.specs.application'), product.application] : null,
  ].filter(Boolean);

  const loadKg = getLoadIndexKg(product.loadIndex);
  const speedKmh = getSpeedIndexKmh(product.speedIndex);

  const handleAddToCart = () => {
    addItem(product, quantity);
    notifySuccess(t('cart.addedToast', { name: `${product.brand} ${product.model}` }));
    openCart();
  };

  return (
    <div className="container has-sticky-cta">
      {/* Breadcrumb */}
      <nav aria-label="breadcrumb" className="mb-3">
        <ol className="breadcrumb text-sm mb-0">
          <li className="breadcrumb-item">
            <Link to="/">{t('productDetail.breadcrumbHome')}</Link>
          </li>
          <li className="breadcrumb-item">
            <Link to="/productos">{t('productDetail.breadcrumbCatalog')}</Link>
          </li>
          <li className="breadcrumb-item active" aria-current="page">
            {product.brand} {product.model}
          </li>
        </ol>
      </nav>

      {/* Top Section: Gallery + Buy Box */}
      <div className="row g-4 mb-4">
        <div className="col-12 col-lg-6">
          <div className="surface-card p-3">
            <div className="product-thumb-wrap rounded mb-3">
              <img
                src={activeImage.path}
                alt={lang === 'en' ? activeImage.altEn : activeImage.altEs}
                width="640"
                height="480"
                className="w-100 h-100 object-fit-cover"
              />
            </div>

            {gallery.length > 1 && (
              <div className="d-flex flex-wrap gap-2">
                {gallery.map((img, idx) => (
                  <button
                    key={img.id}
                    type="button"
                    className={`p-1 rounded border bg-transparent ${
                      idx === selectedImageIdx ? 'border-warning border-2' : ''
                    }`}
                    onClick={() => setSelectedImageIdx(idx)}
                    aria-label={`${product.model} ${idx + 1}`}
                  >
                    <img
                      src={img.path}
                      alt=""
                      width="64"
                      height="64"
                      loading="lazy"
                      className="rounded object-fit-cover d-block"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="col-12 col-lg-6">
          <div className="surface-card p-4 h-100 d-flex flex-column">
            <div className="d-flex justify-content-between align-items-start gap-2 mb-1">
              <span className="fw-semibold" style={{ color: 'var(--text-muted)' }}>
                {product.brand}
              </span>
              <span className={`badge ${AVAILABILITY_BADGE[product.availability]}`}>
                {t(`availability.${product.availability}`)}
              </span>
            </div>

            <h1 className="h2 mb-1">{product.model}</h1>
            <p className="fs-5 mb-2" style={{ color: 'var(--text-muted)' }}>
              {sizeLabel}
            </p>
            <div className="text-sm mb-3" style={{ color: 'var(--text-muted)' }}>
              {t('productDetail.sku')}: <code>{product.sku}</code>
            </div>

            <div className="fs-2 price-value mb-1">{formatPrice(product.price)}</div>
            <div className="text-sm mb-4" style={{ color: 'var(--text-muted)' }}>
              {t('productDetail.vatIncluded')}
            </div>

            <div className="d-none d-md-flex align-items-center gap-3 mb-4">
              <QuantitySelector
                value={quantity}
                max={maxOrderQty}
                onChange={setQuantity}
                disabled={outOfStock}
              />
              <button
                type="button"
                className="btn btn-brand-accent flex-grow-1"
                disabled={outOfStock}
                onClick={handleAddToCart}
              >
                <i className="bi bi-cart-plus me-2" aria-hidden="true" />
                {outOfStock ? t('productDetail.outOfStockCta') : t('productDetail.addToCart')}
              </button>
            </div>

            {/* Direct consultation buttons */}
            <div className="border-top pt-3 mt-auto">
              <div className="d-flex flex-wrap gap-2 mb-2">
                <a
                  href={`https://wa.me/${whatsappDigits}?text=${whatsappText}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-outline-success touch-target flex-grow-1"
                >
                  <i className="bi bi-whatsapp me-2" aria-hidden="true" />
                  {t('productDetail.whatsappCta')}
                </a>
                <a
                  href={`tel:${phone.replace(/\s+/g, '')}`}
                  className="btn btn-outline-secondary touch-target flex-grow-1"
                >
                  <i className="bi bi-telephone me-2" aria-hidden="true" />
                  {t('productDetail.callCta')}
                </a>
              </div>
              <div className="text-sm" style={{ color: 'var(--text-muted)' }}>
                <i className="bi bi-clock me-1" aria-hidden="true" />
                <strong>{t('productDetail.pickupHoursLabel')}:</strong> {pickupHours}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Specs & Meaning of tire size */}
      <div className="row g-4 mb-4">
        <div className="col-12 col-lg-6">
          <section className="surface-card p-4 h-100">
            <h2 className="h5 mb-3">{t('productDetail.specsTitle')}</h2>
            <table className="table table-sm mb-0">
              <tbody>
                {specRows.map(([label, val]) => (
                  <tr key={label}>
                    <th scope="row" className="fw-semibold" style={{ color: 'var(--text-muted)' }}>
                      {label}
                    </th>
                    <td className="text-end fw-medium">{val}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </div>

        <div className="col-12 col-lg-6">
          <section className="surface-card p-4 h-100">
            <h2 className="h5 mb-3">{t('productDetail.meaningTitle')}</h2>
            <table className="table table-sm mb-0">
              <tbody>
                <tr>
                  <th scope="row" style={{ color: 'var(--text-muted)' }}>
                    {t('productDetail.meaning.width')}
                  </th>
                  <td className="text-end fw-medium">
                    {t('productDetail.meaning.widthValue', { value: product.width })}
                  </td>
                </tr>
                <tr>
                  <th scope="row" style={{ color: 'var(--text-muted)' }}>
                    {t('productDetail.meaning.profile')}
                  </th>
                  <td className="text-end fw-medium">
                    {t('productDetail.meaning.profileValue', { value: product.profile })}
                  </td>
                </tr>
                <tr>
                  <th scope="row" style={{ color: 'var(--text-muted)' }}>
                    {t('productDetail.meaning.constructionRim')}
                  </th>
                  <td className="text-end fw-medium">
                    {t('productDetail.meaning.constructionRimValue', {
                      value: product.rimDiameter,
                    })}
                  </td>
                </tr>
                {loadKg && (
                  <tr>
                    <th scope="row" style={{ color: 'var(--text-muted)' }}>
                      {t('productDetail.meaning.loadIndex', { code: product.loadIndex })}
                    </th>
                    <td className="text-end fw-medium">
                      {t('productDetail.meaning.loadIndexValue', { kg: loadKg })}
                    </td>
                  </tr>
                )}
                {speedKmh && (
                  <tr>
                    <th scope="row" style={{ color: 'var(--text-muted)' }}>
                      {t('productDetail.meaning.speedIndex', { code: product.speedIndex })}
                    </th>
                    <td className="text-end fw-medium">
                      {t('productDetail.meaning.speedIndexValue', { kmh: speedKmh })}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </section>
        </div>
      </div>

      {/* Description & Optional Compatible Vehicles */}
      <div className="row g-4 mb-4">
        <div className={compatibleVehicles ? 'col-12 col-lg-6' : 'col-12'}>
          <section className="surface-card p-4 h-100">
            <h2 className="h5 mb-2">{t('productDetail.descriptionTitle')}</h2>
            <p className="mb-0">{description}</p>
          </section>
        </div>

        {compatibleVehicles && (
          <div className="col-12 col-lg-6">
            <section className="surface-card p-4 h-100">
              <h2 className="h5 mb-2">{t('productDetail.compatibleTitle')}</h2>
              <p className="mb-2">{compatibleVehicles}</p>
              <p className="text-sm mb-0" style={{ color: 'var(--text-muted)' }}>
                <i className="bi bi-info-circle me-1" aria-hidden="true" />
                {t('productDetail.compatibleDisclaimer')}
              </p>
            </section>
          </div>
        )}
      </div>

      {/* Mobile Sticky Bottom CTA (< 768px) */}
      <div className="sticky-mobile-cta d-md-none p-2 px-3">
        <div className="d-flex align-items-center justify-content-between gap-2">
          <div>
            <div className="price-value fs-5 lh-1">{formatPrice(product.price)}</div>
            <span className="text-sm" style={{ color: 'var(--text-muted)' }}>
              {sizeLabel}
            </span>
          </div>
          <QuantitySelector
            value={quantity}
            max={maxOrderQty}
            onChange={setQuantity}
            disabled={outOfStock}
          />
          <button
            type="button"
            className="btn btn-brand-accent px-3"
            disabled={outOfStock}
            onClick={handleAddToCart}
            aria-label={t('productDetail.addToCart')}
          >
            <i className="bi bi-cart-plus" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
