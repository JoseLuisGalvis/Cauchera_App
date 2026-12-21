import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { productsApi } from '../services/products.api.js';
import { usePublicSettings } from '../hooks/usePublicSettings.js';
import {
  readStoredCart,
  reconcileCartWithLiveProducts,
  writeStoredCart,
} from '../utils/cartReconciler.js';

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const settings = usePublicSettings();
  const maxUnitsPerOrder = settings?.maxUnitsPerOrder || 8;

  const [rawItems, setRawItems] = useState(readStoredCart);
  const [liveProducts, setLiveProducts] = useState({});
  const [changesById, setChangesById] = useState({});
  const [revalidating, setRevalidating] = useState(false);
  const [revalidationError, setRevalidationError] = useState('');

  const [isOpen, setIsOpen] = useState(false);
  const [pulseCount, setPulseCount] = useState(0);
  const [lastRemoved, setLastRemoved] = useState(null);
  const undoTimerRef = useRef(null);

  useEffect(() => {
    writeStoredCart(rawItems);
  }, [rawItems]);

  useEffect(() => {
    return () => {
      if (undoTimerRef.current) {
        window.clearTimeout(undoTimerRef.current);
      }
    };
  }, []);

  const revalidateCart = useCallback(async () => {
    if (rawItems.length === 0) {
      setChangesById({});
      setRevalidationError('');
      return { items: [], subtotal: 0, hasAnyChange: false };
    }

    setRevalidating(true);
    setRevalidationError('');
    try {
      const ids = rawItems.map((i) => i.productId).join(',');
      const [productsRes, publicSettings] = await Promise.all([
        productsApi.list({ ids, limit: 50 }),
        productsApi.getPublicSettings().catch(() => null),
      ]);

      const fetched = productsRes.items || [];
      const effectiveMax = publicSettings?.maxUnitsPerOrder || maxUnitsPerOrder;
      const result = reconcileCartWithLiveProducts(rawItems, fetched, effectiveMax);

      const nextLiveMap = {};
      fetched.forEach((p) => {
        nextLiveMap[p.id] = p;
      });
      setLiveProducts(nextLiveMap);

      const nextChanges = {};
      result.items.forEach((row) => {
        if (row.changes.length > 0) {
          nextChanges[row.productId] = row.changes;
        }
      });
      setChangesById(nextChanges);

      setRawItems(
        result.items.map((row) => ({
          productId: row.productId,
          quantity: row.quantity,
          snapshotPrice: row.snapshotPrice,
        }))
      );

      return result;
    } catch (error) {
      setRevalidationError(error.message);
      return null;
    } finally {
      setRevalidating(false);
    }
  }, [rawItems, maxUnitsPerOrder]);

  const openCart = useCallback(() => {
    setIsOpen(true);
  }, []);

  useEffect(() => {
    if (isOpen) {
      revalidateCart();
    }
    // Only run revalidation when opening the offcanvas
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  const closeCart = useCallback(() => {
    setIsOpen(false);
  }, []);

  const addItem = useCallback(
    (product, quantity = 1) => {
      if (!product || !product.id || product.stock <= 0) return;
      const limit = Math.min(product.stock, maxUnitsPerOrder);

      setLiveProducts((prev) => ({ ...prev, [product.id]: product }));
      setChangesById((prev) => {
        if (!prev[product.id]) return prev;
        const next = { ...prev };
        delete next[product.id];
        return next;
      });

      setRawItems((prev) => {
        const idx = prev.findIndex((i) => i.productId === product.id);
        if (idx >= 0) {
          const updated = [...prev];
          updated[idx] = {
            ...updated[idx],
            quantity: Math.min(limit, updated[idx].quantity + quantity),
            snapshotPrice: Number(product.price),
          };
          return updated;
        }
        return [
          ...prev,
          {
            productId: product.id,
            quantity: Math.min(limit, Math.max(1, quantity)),
            snapshotPrice: Number(product.price),
          },
        ];
      });

      setPulseCount((c) => c + 1);
    },
    [maxUnitsPerOrder]
  );

  const updateQuantity = useCallback(
    (productId, nextQuantity) => {
      const live = liveProducts[productId];
      const limit = live ? Math.min(live.stock, maxUnitsPerOrder) : maxUnitsPerOrder;
      const clamped = Math.min(Math.max(1, nextQuantity), Math.max(1, limit));

      setRawItems((prev) =>
        prev.map((item) => (item.productId === productId ? { ...item, quantity: clamped } : item))
      );
    },
    [liveProducts, maxUnitsPerOrder]
  );

  const removeItem = useCallback(
    (productId) => {
      const target = rawItems.find((i) => i.productId === productId);
      if (!target) return;

      setRawItems((prev) => prev.filter((i) => i.productId !== productId));
      setChangesById((prev) => {
        if (!prev[productId]) return prev;
        const next = { ...prev };
        delete next[productId];
        return next;
      });

      setLastRemoved({
        item: target,
        product: liveProducts[productId] || null,
      });

      if (undoTimerRef.current) {
        window.clearTimeout(undoTimerRef.current);
      }
      undoTimerRef.current = window.setTimeout(() => {
        setLastRemoved(null);
      }, 5000);
    },
    [rawItems, liveProducts]
  );

  const undoRemove = useCallback(() => {
    if (!lastRemoved) return;
    if (undoTimerRef.current) {
      window.clearTimeout(undoTimerRef.current);
    }
    const { item, product } = lastRemoved;
    if (product) {
      setLiveProducts((prev) => ({ ...prev, [product.id]: product }));
    }
    setRawItems((prev) => {
      if (prev.some((i) => i.productId === item.productId)) return prev;
      return [...prev, item];
    });
    setLastRemoved(null);
  }, [lastRemoved]);

  const clearCart = useCallback(() => {
    setRawItems([]);
    setChangesById({});
    setLastRemoved(null);
  }, []);

  const items = useMemo(
    () =>
      rawItems.map((raw) => {
        const product = liveProducts[raw.productId] || null;
        const unitPrice = product ? Number(product.price) : raw.snapshotPrice || 0;
        const available = product ? product.stock > 0 : true;
        const maxAllowed = product ? Math.min(product.stock, maxUnitsPerOrder) : maxUnitsPerOrder;
        return {
          ...raw,
          product,
          unitPrice,
          available,
          maxAllowed,
          lineTotal: available ? unitPrice * raw.quantity : 0,
          changes: changesById[raw.productId] || [],
        };
      }),
    [rawItems, liveProducts, maxUnitsPerOrder, changesById]
  );

  const itemCount = useMemo(
    () => rawItems.reduce((sum, item) => sum + item.quantity, 0),
    [rawItems]
  );

  const subtotal = useMemo(() => items.reduce((sum, item) => sum + item.lineTotal, 0), [items]);

  const hasChanges = useMemo(() => Object.keys(changesById).length > 0, [changesById]);
  const hasUnavailableItems = useMemo(
    () => items.some((item) => !item.available || !item.product),
    [items]
  );

  const value = useMemo(
    () => ({
      items,
      itemCount,
      subtotal,
      maxUnitsPerOrder,
      isOpen,
      pulseCount,
      revalidating,
      revalidationError,
      hasChanges,
      hasUnavailableItems,
      lastRemoved,
      openCart,
      closeCart,
      addItem,
      updateQuantity,
      removeItem,
      undoRemove,
      clearCart,
      revalidateCart,
    }),
    [
      items,
      itemCount,
      subtotal,
      maxUnitsPerOrder,
      isOpen,
      pulseCount,
      revalidating,
      revalidationError,
      hasChanges,
      hasUnavailableItems,
      lastRemoved,
      openCart,
      closeCart,
      addItem,
      updateQuantity,
      removeItem,
      undoRemove,
      clearCart,
      revalidateCart,
    ]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCartContext() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return ctx;
}
