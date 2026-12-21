import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useCart } from '../hooks/useCart.js';
import { formatPrice } from '../utils/formatPrice.js';
import { CartItemRow } from './CartItemRow.jsx';

export function CartOffcanvas() {
  const { t } = useTranslation();
  const {
    items,
    itemCount,
    subtotal,
    isOpen,
    revalidating,
    revalidationError,
    hasChanges,
    hasUnavailableItems,
    lastRemoved,
    closeCart,
    updateQuantity,
    removeItem,
    undoRemove,
    revalidateCart,
  } = useCart();

  if (!isOpen) return null;

  return (
    <>
      <div className="offcanvas-backdrop fade show" onClick={closeCart} aria-hidden="true" />
      <aside
        className="offcanvas offcanvas-end show cart-offcanvas"
        tabIndex="-1"
        role="dialog"
        aria-modal="true"
        aria-labelledby="cart-offcanvas-title"
        style={{ visibility: 'visible' }}
      >
        <div className="offcanvas-header border-bottom">
          <h2 id="cart-offcanvas-title" className="offcanvas-title h5 mb-0">
            <i className="bi bi-cart3 me-2" aria-hidden="true" />
            {t('cart.title')} ({itemCount})
          </h2>
          <button
            type="button"
            className="btn-close touch-target"
            aria-label={t('common.close')}
            onClick={closeCart}
          />
        </div>

        <div className="offcanvas-body d-flex flex-column gap-3">
          {revalidating && (
            <div
              className="d-flex align-items-center gap-2 text-sm"
              style={{ color: 'var(--text-muted)' }}
            >
              <span className="spinner-border spinner-border-sm" aria-hidden="true" />
              {t('cart.revalidating')}
            </div>
          )}

          {revalidationError && (
            <div className="alert alert-danger py-2 d-flex justify-content-between align-items-center mb-0">
              <span className="text-sm">{revalidationError}</span>
              <button
                type="button"
                className="btn btn-sm btn-outline-danger"
                onClick={revalidateCart}
              >
                {t('common.retry')}
              </button>
            </div>
          )}

          {hasChanges && (
            <div className="alert alert-warning py-2 mb-0 text-sm" role="status">
              <i className="bi bi-exclamation-triangle-fill me-2" aria-hidden="true" />
              {t('cart.changesBanner')}
            </div>
          )}

          {lastRemoved && (
            <div
              className="alert alert-secondary py-2 mb-0 d-flex justify-content-between align-items-center gap-2 text-sm"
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
            <div className="text-center my-auto py-5">
              <i className="bi bi-cart-x fs-1 opacity-50 d-block mb-2" aria-hidden="true" />
              <p className="mb-3" style={{ color: 'var(--text-muted)' }}>
                {t('cart.empty')}
              </p>
              <Link to="/productos" className="btn btn-brand-accent px-4" onClick={closeCart}>
                {t('home.ctaProducts')}
              </Link>
            </div>
          ) : (
            <div className="d-flex flex-column gap-3">
              {items.map((item) => (
                <CartItemRow
                  key={item.productId}
                  item={item}
                  onUpdateQuantity={updateQuantity}
                  onRemove={removeItem}
                  onNavigate={closeCart}
                />
              ))}
            </div>
          )}
        </div>

        {items.length > 0 && (
          <div className="border-top p-3" style={{ backgroundColor: 'var(--surface)' }}>
            <div className="d-flex justify-content-between align-items-center mb-1">
              <span className="fw-semibold">{t('cart.totalLabel')}</span>
              <span className="fs-4 price-value">{formatPrice(subtotal)}</span>
            </div>
            <div className="text-sm mb-3" style={{ color: 'var(--text-muted)' }}>
              {t('cart.pickupNote')}
            </div>

            <div className="d-flex flex-column gap-2">
              {hasUnavailableItems ? (
                <button type="button" className="btn btn-brand-accent w-100" disabled>
                  {t('cart.removeUnavailableFirst')}
                </button>
              ) : (
                <Link to="/checkout" className="btn btn-brand-accent w-100" onClick={closeCart}>
                  {t('cart.goToCheckout')}
                </Link>
              )}
              <div className="d-flex gap-2">
                <Link
                  to="/carrito"
                  className="btn btn-outline-secondary touch-target flex-grow-1"
                  onClick={closeCart}
                >
                  {t('cart.viewFullCart')}
                </Link>
                <button
                  type="button"
                  className="btn btn-outline-secondary touch-target flex-grow-1"
                  onClick={closeCart}
                >
                  {t('cart.continueShopping')}
                </button>
              </div>
            </div>
          </div>
        )}
      </aside>
    </>
  );
}
