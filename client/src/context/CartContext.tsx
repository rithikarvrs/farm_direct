import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { api } from '../lib/api';
import { useAuth } from './AuthContext';
import { Product } from '../types';

export interface CartEntry {
  product: Product;
  qty: number;
}

interface CartContextValue {
  items: CartEntry[];
  totalCount: number;
  totalAmount: number;
  loading: boolean;
  addItem: (product: Product, qty?: number) => Promise<void>;
  updateQty: (productId: string, qty: number) => Promise<void>;
  removeItem: (productId: string) => Promise<void>;
  clearCart: () => Promise<void>;
  refreshCart: () => Promise<void>;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const { user, token } = useAuth();
  const [items, setItems] = useState<CartEntry[]>([]);
  const [loading, setLoading] = useState(false);

  const loadLocalGuestCart = (): CartEntry[] => {
    try {
      const saved = localStorage.getItem('uh_guest_cart');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  };

  const refreshCart = useCallback(async () => {
    if (!token || !user) {
      setItems(loadLocalGuestCart());
      return;
    }
    setLoading(true);
    try {
      const { data } = await api.get('/cart');
      setItems(data.items || []);
    } catch {
      // keep existing items on transient error
    } finally {
      setLoading(false);
    }
  }, [token, user]);

  // Sync guest cart items into DB cart upon login!
  useEffect(() => {
    const syncAndLoad = async () => {
      if (token && user) {
        const guest = loadLocalGuestCart();
        if (guest.length > 0) {
          for (const g of guest) {
            try {
              await api.post('/cart', { productId: g.product.id, qty: g.qty });
            } catch {
              // skip unavailable item
            }
          }
          localStorage.removeItem('uh_guest_cart');
        }
        await refreshCart();
      } else {
        setItems(loadLocalGuestCart());
      }
    };
    syncAndLoad();
  }, [token, user, refreshCart]);

  const addItem = async (product: Product, qty = 1) => {
    if (token && user) {
      const { data } = await api.post('/cart', { productId: product.id, qty });
      setItems(data.items || []);
      return;
    }
    setItems((prev) => {
      const existing = prev.find((i) => i.product.id === product.id);
      const next = existing
        ? prev.map((i) =>
            i.product.id === product.id
              ? { ...i, product, qty: Math.min(product.stock, i.qty + qty) }
              : i
          )
        : [...prev, { product, qty: Math.min(product.stock, Math.max(1, qty)) }];
      localStorage.setItem('uh_guest_cart', JSON.stringify(next));
      return next;
    });
  };

  const updateQty = async (productId: string, qty: number) => {
    if (token && user) {
      const { data } = await api.put(`/cart/${productId}`, { qty });
      setItems(data.items || []);
      return;
    }
    setItems((prev) => {
      const next =
        qty <= 0
          ? prev.filter((i) => i.product.id !== productId)
          : prev.map((i) =>
              i.product.id === productId
                ? { ...i, qty: Math.min(i.product.stock, qty) }
                : i
            );
      localStorage.setItem('uh_guest_cart', JSON.stringify(next));
      return next;
    });
  };

  const removeItem = async (productId: string) => {
    if (token && user) {
      const { data } = await api.delete(`/cart/${productId}`);
      setItems(data.items || []);
      return;
    }
    setItems((prev) => {
      const next = prev.filter((i) => i.product.id !== productId);
      localStorage.setItem('uh_guest_cart', JSON.stringify(next));
      return next;
    });
  };

  const clearCart = async () => {
    if (token && user) {
      await api.delete('/cart');
      setItems([]);
      return;
    }
    localStorage.removeItem('uh_guest_cart');
    setItems([]);
  };

  const totalCount = items.reduce((s, i) => s + i.qty, 0);
  const totalAmount = items.reduce((s, i) => s + Number(i.product.price || 0) * i.qty, 0);

  return (
    <CartContext.Provider
      value={{ items, totalCount, totalAmount, loading, addItem, updateQty, removeItem, clearCart, refreshCart }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside CartProvider');
  return ctx;
}
