import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { QuantitySelector } from './QuantitySelector.jsx';
import { formatPrice } from '../utils/formatPrice.js';
import { formatTireSize } from '../utils/formatTireSize.js';

export function CartItemRow({ item, onUpdateQuantity, onRemove, onNavigate }) {
  const { t, i18n } = useTranslation();
  const lang = (i18n.resolvedLanguage || i18n.language || 'es').slice(0, 2);
  const product = item.product;
  const hasChange = item.changes && item.changes.length > 0;

  const imgSrc = product?.primaryImage?.path || '/images/tire-placeholder.webp';
  const imgAlt =
    (lang === 'en' ? product?.primaryImage?.altEn : product?.primaryImage?.altEs) ||
    (product ? `${product.brand} ${product.model}` : t('cart.unavailableItem'));

  const renderChangeText = (change) => {
    switch (change.type) {
      case 'PRICE_CHANGED':
        return t('cart.changes.priceChanged', {
          oldPrice: formatPrice(change.previousPrice),
          newPrice: formatPrice(change.newPrice),
        });
      case 'STOCK_ADJUSTED':
        return t('cart.changes.stockAdjusted', {
          oldQty: change.previousQuantity,
          newQty: change.newQuantity,
        });
      case 'MAX_ORDER_ADJUSTED':
        return t('cart.changes.maxOrderAdjusted', { newQty: change.newQuantity });
      case 'OUT_OF_STOCK':
        return t('cart.changes.outOfStock');
      case 'UNAVAILABLE':
        return t('cart.changes.unavailable');
      default:
        return '';
    }
  };

  return (
    <div
      className={`border rounded-3 p-3 ${hasChange ? 'cart-item-changed' : ''}`}
      style={hasChange ? undefined : { backgroundColor: 'var(--surface)' }}
    >
      <div className="d-flex gap-3">
        <img
          src={imgSrc}
          alt={imgAlt}
          width="72"
          height="54"
          loading="lazy"
          className="rounded object-fit-cover flex-shrink-0"
        />

        <div className="flex-grow-1 min-w-0">
          <div className="d-flex justify-content-between align-items-start gap-2">
            <div className="min-w-0">
              {product ? (
                <Link
                  to={`/cauchos/${product.slug}`}
                  className="fw-semibold text-decoration-none text-reset d-block text-truncate"
                  onClick={onNavigate}
                >
                  {product.brand} {product.model}
                </Link>
              ) : (
                <span className="fw-semibold d-block">{t('cart.unavailableItem')}</span>
              )}
              {product && (
                <div className="text-sm" style={{ color: 'var(--text-muted)' }}>
                  {formatTireSize(product)} · {formatPrice(item.unitPrice)}
                </div>
              )}
            </div>

            <button
              type="button"
              className="btn btn-sm btn-outline-danger touch-target flex-shrink-0"
              onClick={() => onRemove(item.productId)}
              aria-label={t('cart.remove')}
            >
              <i className="bi bi-trash" aria-hidden="true" />
            </button>
          </div>

          {hasChange && (
            <div className="mt-2 p-2 rounded bg-warning-subtle text-dark text-sm" role="status">
              {item.changes.map((ch, idx) => (
                <div key={idx}>
                  <i className="bi bi-exclamation-triangle-fill me-1" aria-hidden="true" />
                  {renderChangeText(ch)}
                </div>
              ))}
            </div>
          )}

          <div className="d-flex justify-content-between align-items-center gap-2 mt-3">
            {product && item.available ? (
              <QuantitySelector
                value={item.quantity}
                max={item.maxAllowed}
                onChange={(qty) => onUpdateQuantity(item.productId, qty)}
              />
            ) : (
              <span className="badge text-bg-secondary">{t('availability.OUT_OF_STOCK')}</span>
            )}
            <div className="price-value fs-6">{formatPrice(item.lineTotal)}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
