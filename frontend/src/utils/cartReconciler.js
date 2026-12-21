export const CART_STORAGE_KEY = 'micaucho_cart';

export function readStoredCart() {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item) => Number.isInteger(item?.productId) && item.productId > 0)
      .map((item) => ({
        productId: item.productId,
        quantity: Math.max(1, Math.floor(Number(item.quantity) || 1)),
        snapshotPrice:
          item.snapshotPrice !== undefined && Number.isFinite(Number(item.snapshotPrice))
            ? Number(item.snapshotPrice)
            : null,
      }));
  } catch {
    return [];
  }
}

export function writeStoredCart(items) {
  if (typeof window === 'undefined') return;
  const compact = items.map((item) => ({
    productId: item.productId,
    quantity: item.quantity,
    ...(item.snapshotPrice !== null && item.snapshotPrice !== undefined
      ? { snapshotPrice: item.snapshotPrice }
      : {}),
  }));
  window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(compact));
}

/**
 * Reconciles client cart lines with live MySQL products returned by GET /api/v1/products?ids=...
 * Marks any item whose price, stock, or active state changed so the UI highlights it in yellow.
 */
export function reconcileCartWithLiveProducts(cartItems, liveProducts, maxUnitsPerOrder = 8) {
  const byId = new Map(liveProducts.map((p) => [p.id, p]));
  let hasAnyChange = false;

  const reconciled = cartItems.map((item) => {
    const live = byId.get(item.productId);
    const changes = [];

    if (!live) {
      hasAnyChange = true;
      changes.push({ type: 'UNAVAILABLE' });
      return {
        ...item,
        product: null,
        available: false,
        maxAllowed: 0,
        lineTotal: 0,
        changes,
      };
    }

    const maxAllowed = Math.min(live.stock, maxUnitsPerOrder);
    let adjustedQuantity = item.quantity;

    if (live.stock <= 0) {
      hasAnyChange = true;
      changes.push({ type: 'OUT_OF_STOCK' });
    } else if (item.quantity > maxAllowed) {
      hasAnyChange = true;
      adjustedQuantity = maxAllowed;
      changes.push({
        type: live.stock < maxUnitsPerOrder ? 'STOCK_ADJUSTED' : 'MAX_ORDER_ADJUSTED',
        previousQuantity: item.quantity,
        newQuantity: adjustedQuantity,
      });
    }

    if (
      item.snapshotPrice !== null &&
      item.snapshotPrice !== undefined &&
      Math.abs(Number(live.price) - Number(item.snapshotPrice)) > 0.001
    ) {
      hasAnyChange = true;
      changes.push({
        type: 'PRICE_CHANGED',
        previousPrice: Number(item.snapshotPrice),
        newPrice: Number(live.price),
      });
    }

    return {
      productId: item.productId,
      quantity: adjustedQuantity,
      snapshotPrice: Number(live.price),
      product: live,
      available: live.stock > 0,
      maxAllowed,
      lineTotal: live.stock > 0 ? Number(live.price) * adjustedQuantity : 0,
      changes,
    };
  });

  const subtotal = reconciled.reduce((acc, row) => acc + row.lineTotal, 0);
  return { items: reconciled, subtotal, hasAnyChange };
}
