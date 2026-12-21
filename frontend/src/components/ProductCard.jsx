import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { formatPrice } from '../utils/formatPrice.js';
import { formatTireSize } from '../utils/formatTireSize.js';

const AVAILABILITY_BADGE = {
  IN_STOCK: 'text-bg-success',
  LOW_STOCK: 'text-bg-warning',
  OUT_OF_STOCK: 'text-bg-secondary',
};

export function ProductCard({ product }) {
  const { t, i18n } = useTranslation();
  const lang = (i18n.resolvedLanguage || i18n.language || 'es').slice(0, 2);
  const sizeLabel = formatTireSize(product);
  const imgSrc = product.primaryImage?.path || '/images/tire-placeholder.webp';
  const imgAlt =
    (lang === 'en' ? product.primaryImage?.altEn : product.primaryImage?.altEs) ||
    `${product.brand} ${product.model} ${sizeLabel}`;

  return (
    <article className="product-card h-100 d-flex flex-column">
      <Link
        to={`/cauchos/${product.slug}`}
        className="product-thumb-wrap d-block position-relative"
      >
        <img
          src={imgSrc}
          alt={imgAlt}
          width="480"
          height="360"
          loading="lazy"
          className="w-100 h-100 object-fit-cover"
        />
        <span
          className={`badge ${AVAILABILITY_BADGE[product.availability] || 'text-bg-secondary'} position-absolute top-0 end-0 m-2`}
        >
          {t(`availability.${product.availability}`)}
        </span>
      </Link>

      <div className="p-3 d-flex flex-column flex-grow-1">
        <div className="text-sm fw-semibold" style={{ color: 'var(--text-muted)' }}>
          {product.brand}
        </div>
        <h3 className="h6 fw-bold mb-1">
          <Link to={`/cauchos/${product.slug}`} className="text-decoration-none text-reset">
            {product.model}
          </Link>
        </h3>
        <div className="text-sm mb-3" style={{ color: 'var(--text-muted)' }}>
          {sizeLabel}
        </div>

        <div className="mt-auto">
          <div className="fs-5 price-value mb-2">{formatPrice(product.price)}</div>
          <Link to={`/cauchos/${product.slug}`} className="btn btn-brand-accent w-100">
            {t('catalog.viewMore')}
          </Link>
        </div>
      </div>
    </article>
  );
}
