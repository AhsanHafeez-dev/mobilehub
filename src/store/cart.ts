"use client";

import { useEffect, useState } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { CartItem, Product } from "@/types";

const MAX_QUANTITY = 99;
const STORAGE_KEY = "mobile-hub-cart";

export interface CartState {
  items: CartItem[];
  addItem: (product: Product, quantity?: number) => void;
  removeItem: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
}

function safeQuantity(quantity: number): number {
  if (!Number.isFinite(quantity)) return 1;
  return Math.min(MAX_QUANTITY, Math.max(1, Math.trunc(quantity)));
}

export const useCartStore = create<CartState>()(
  persist(
    (set) => ({
      items: [],

      addItem: (product, quantity = 1) =>
        set((state) => {
          const amount = safeQuantity(quantity);
          const existing = state.items.find((item) => item.productId === product.id);

          if (existing) {
            return {
              items: state.items.map((item) =>
                item.productId === product.id
                  ? {
                      ...item,
                      name: product.name,
                      slug: product.slug,
                      imageUrl: product.imageUrl,
                      price: product.price,
                      quantity: Math.min(MAX_QUANTITY, item.quantity + amount),
                    }
                  : item,
              ),
            };
          }

          const item: CartItem = {
            productId: product.id,
            name: product.name,
            slug: product.slug,
            imageUrl: product.imageUrl,
            price: product.price,
            quantity: amount,
          };

          return { items: [...state.items, item] };
        }),

      removeItem: (productId) =>
        set((state) => ({
          items: state.items.filter((item) => item.productId !== productId),
        })),

      updateQuantity: (productId, quantity) =>
        set((state) => {
          if (quantity <= 0) {
            return {
              items: state.items.filter((item) => item.productId !== productId),
            };
          }

          return {
            items: state.items.map((item) =>
              item.productId === productId
                ? { ...item, quantity: safeQuantity(quantity) }
                : item,
            ),
          };
        }),

      clearCart: () => set({ items: [] }),
    }),
    {
      name: STORAGE_KEY,
      skipHydration: true,
      partialize: (state) => ({ items: state.items }),
      /*
       * Keep anything added in memory before rehydration finishes and merge it
       * with the saved cart, so a very fast "Add to cart" click is never lost.
       */
      merge: (persistedState, currentState) => {
        const persistedItems = (persistedState as Partial<CartState> | undefined)?.items;
        const items = Array.isArray(persistedItems) ? persistedItems : [];

        const merged = new Map<string, CartItem>();
        for (const item of items) merged.set(item.productId, item);
        for (const item of currentState.items) merged.set(item.productId, item);

        return { ...currentState, items: [...merged.values()] };
      },
    },
  ),
);

let hydrationPromise: Promise<void> | null = null;

function rehydrateCart(): Promise<void> {
  if (!hydrationPromise) {
    hydrationPromise = Promise.resolve(useCartStore.persist.rehydrate())
      .then(() => undefined)
      .catch((error) => {
        console.error("Unable to restore the saved cart", error);
      });
  }
  return hydrationPromise;
}

export function useHydratedCart() {
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    let active = true;

    void rehydrateCart().then(() => {
      if (active) setHydrated(true);
    });

    return () => {
      active = false;
    };
  }, []);

  const storedItems = useCartStore((state) => state.items);
  const addItem = useCartStore((state) => state.addItem);
  const removeItem = useCartStore((state) => state.removeItem);
  const updateQuantity = useCartStore((state) => state.updateQuantity);
  const clearCart = useCartStore((state) => state.clearCart);

  const items = hydrated ? storedItems : [];
  const itemCount = items.reduce((total, item) => total + item.quantity, 0);
  const subtotal = items.reduce((total, item) => total + item.price * item.quantity, 0);

  return {
    hydrated,
    items,
    itemCount,
    subtotal,
    addItem,
    removeItem,
    updateQuantity,
    clearCart,
  };
}
