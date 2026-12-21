import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useCart } from '../hooks/useCart.js';
import { usePageMeta } from '../hooks/usePageMeta.js';
import { formatPrice } from '../utils/formatPrice.js';
import { CartItemRow } from '../components/CartItemRow.jsx';

export function Cart() {
  const { t } = useTranslation();
  const {
    items,
    itemCount,
    subtotal,
    revalidating,
    revalidationError,
    hasChanges,
    hasUnavailableItems,
    lastRemoved,
    updateQuantity,
    removeItem,
    undoRemove,
    revalidateCart,
  } = useCart();

  usePageMeta({
    title: `${t('cart.title')} — Mi Caucho`,
    description: t('cart.pickupNote'),
  });

  useEffect(() => {
    revalidateCart();
    // Revalidate live stock & prices on page entry
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="container">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
        <h1 className="h2 mb-0">
          {t('cart.title')} ({itemCount})
        </h1>
        {items.length > 0 && (
          <button
            type="button"
            className="btn btn-outline-secondary btn-sm touch-target"
            onClick={revalidateCart}
            disabled={revalidating}
          >
            <i className="bi bi-arrow-clockwise me-1" aria-hidden="true" />
            {revalidating ? t('cart.revalidating') : t('cart.revalidateBtn')}
          </button>
        )}
      </div>

      {revalidationError && (
        <div className="alert alert-danger d-flex justify-content-between align-items-center">
          <span>{revalidationError}</span>
          <button type="button" className="btn btn-sm btn-outline-danger" onClick={revalidateCart}>
            {t('common.retry')}
          </button>
        </div>
      )}

      {hasChanges && (
        <div className="alert alert-warning" role="status">
          <i className="bi bi-exclamation-triangle-fill me-2" aria-hidden="true" />
          {t('cart.changesBanner')}
        </div>
      )}

      {lastRemoved && (
        <div
          className="alert alert-secondary d-flex justify-content-between align-items-center gap-2"
          role="status"
        >
          <span>{t('cart.itemRemoved')}</span>
          <button
            type="button"
            className="btn btn-sm btn-outline-dark fw-semibold"
            onClick={undoRemove}
          >
            {t('cart.undo')}
          </button>
        </div>
      )}

      {items.length === 0 ? (
        <div className="surface-card p-5 text-center">
          <i className="bi bi-cart-x fs-1 opacity-50 d-block mb-2" aria-hidden="true" />
          <h2 className="h5 mb-2">{t('cart.empty')}</h2>
          <Link to="/productos" className="btn btn-brand-accent mt-2 px-4">
            {t('home.ctaProducts')}
          </Link>
        </div>
      ) : (
        <div className="row g-4">
          <div className="col-12 col-lg-8 d-flex flex-column gap-3">
            {items.map((item) => (
              <CartItemRow
                key={item.productId}
                item={item}
                onUpdateQuantity={updateQuantity}
                onRemove={removeItem}
              />
            ))}
          </div>

          <div className="col-12 col-lg-4">
            <aside className="surface-card p-4 sticky-top" style={{ top: '112px' }}>
              <h2 className="h5 mb-3">{t('cart.summaryTitle')}</h2>
              <div className="d-flex justify-content-between mb-2">
                <span style={{ color: 'var(--text-muted)' }}>
                  {t('cart.subtotalLabel', { count: itemCount })}
                </span>
                <span className="fw-semibold">{formatPrice(subtotal)}</span>
              </div>
              <div className="d-flex justify-content-between pb-3 mb-3 border-bottom">
                <span style={{ color: 'var(--text-muted)' }}>{t('cart.pickupLabel')}</span>
                <span className="text-success fw-semibold">{t('cart.pickupFree')}</span>
              </div>
              <div className="d-flex justify-content-between align-items-center mb-3">
                <span className="fw-bold">{t('cart.totalLabel')}</span>
                <span className="fs-4 price-value">{formatPrice(subtotal)}</span>
              </div>

              {hasUnavailableItems ? (
                <button type="button" className="btn btn-brand-accent w-100 mb-2" disabled>
                  {t('cart.removeUnavailableFirst')}
                </button>
              ) : (
                <Link to="/checkout" className="btn btn-brand-accent w-100 mb-2">
                  {t('cart.goToCheckout')}
                </Link>
              )}

              <Link to="/productos" className="btn btn-outline-secondary touch-target w-100">
                {t('cart.continueShopping')}
              </Link>
            </aside>
          </div>
        </div>
      )}
    </div>
  );
}
