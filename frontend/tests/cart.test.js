import { describe, it, expect, beforeEach } from 'vitest';
import {
  CART_STORAGE_KEY,
  readStoredCart,
  reconcileCartWithLiveProducts,
  writeStoredCart,
} from '../src/utils/cartReconciler.js';

describe('E7 Cart persistence and live API revalidation', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('persists productId and quantity in localStorage and survives reload', () => {
    writeStoredCart([
      { productId: 13, quantity: 2, snapshotPrice: 198000 },
      { productId: 1, quantity: 4, snapshotPrice: 245000 },
    ]);

    expect(window.localStorage.getItem(CART_STORAGE_KEY)).toBeTruthy();
    expect(readStoredCart()).toEqual([
      { productId: 13, quantity: 2, snapshotPrice: 198000 },
      { productId: 1, quantity: 4, snapshotPrice: 245000 },
    ]);
  });

  it('detects price changes and stock drops made from admin and flags items for yellow highlight', () => {
    const cart = [
      { productId: 13, quantity: 4, snapshotPrice: 198000 },
      { productId: 14, quantity: 2, snapshotPrice: 259000 },
      { productId: 99, quantity: 1, snapshotPrice: 100000 },
    ];

    const liveProducts = [
      { id: 13, brand: 'Bridgestone', model: 'Turanza ER300', price: 210000, stock: 2 },
      { id: 14, brand: 'Bridgestone', model: 'Turanza T005', price: 259000, stock: 0 },
    ];

    const result = reconcileCartWithLiveProducts(cart, liveProducts, 8);
    expect(result.hasAnyChange).toBe(true);

    // Item 13: price changed AND stock dropped from 4 -> 2
    expect(result.items[0].quantity).toBe(2);
    expect(result.items[0].snapshotPrice).toBe(210000);
    expect(result.items[0].lineTotal).toBe(420000);
    expect(result.items[0].changes.map((c) => c.type)).toEqual(['STOCK_ADJUSTED', 'PRICE_CHANGED']);

    // Item 14: out of stock
    expect(result.items[1].available).toBe(false);
    expect(result.items[1].lineTotal).toBe(0);
    expect(result.items[1].changes.map((c) => c.type)).toEqual(['OUT_OF_STOCK']);

    // Item 99: deactivated / missing
    expect(result.items[2].available).toBe(false);
    expect(result.items[2].changes.map((c) => c.type)).toEqual(['UNAVAILABLE']);

    expect(result.subtotal).toBe(420000);
  });

  it('caps quantities by maxUnitsPerOrder (RN-02)', () => {
    const cart = [{ productId: 1, quantity: 10, snapshotPrice: 100000 }];
    const live = [{ id: 1, brand: 'Bridgestone', model: 'ER370', price: 100000, stock: 20 }];

    const result = reconcileCartWithLiveProducts(cart, live, 8);
    expect(result.items[0].quantity).toBe(8);
    expect(result.items[0].changes[0].type).toBe('MAX_ORDER_ADJUSTED');
  });
});
