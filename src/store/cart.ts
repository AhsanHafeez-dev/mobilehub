"use client";

import { useEffect, useState } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { CartItem, Product } from "@/types";

const MAX_QUANTITY = 99;
const STORAGE_KEY = "mobile-hub-cart";

export type AddCartItemInput = {
  product: Product;
  quantity?: number;
  /** Final unit price to charge (already includes any discount). */
  unitPrice?: number;
  variant?: {
    id: string;
    color?: string | null;
    size?: string | null;
    imageUrl?: string | null;
    price?: number | null;
  } | null;
};

export interface CartState {
  items: CartItem[];
  addItem: (input: AddCartItemInput) => void;
  removeItem: (lineId: string) => void;
  updateQuantity: (lineId: string, quantity: number) => void;
  clearCart: () => void;
}

function safeQuantity(quantity: number): number {
  if (!Number.isFinite(quantity)) return 1;
  return Math.min(MAX_QUANTITY, Math.max(1, Math.trunc(quantity)));
}

export function cartLineId(productId: string, variantId?: string | null): string {
  return variantId ? `${productId}::${variantId}` : productId;
}

export const useCartStore = create<CartState>()(
  persist(
    (set) => ({
      items: [],

      addItem: ({ product, quantity = 1, variant = null, unitPrice }) =>
        set((state) => {
          const amount = safeQuantity(quantity);
          const variantId = variant?.id ?? null;
          const lineId = cartLineId(product.id, variantId);
          const existing = state.items.find(
            (item) => cartLineId(item.productId, item.variantId) === lineId,
          );

          const resolvedPrice = unitPrice ?? variant?.price ?? product.price;
          const resolvedImage = variant?.imageUrl || product.imageUrl;
          const resolvedColor = variant?.color ?? null;
          const resolvedSize = variant?.size ?? null;

          if (existing) {
            return {
              items: state.items.map((item) =>
                cartLineId(item.productId, item.variantId) === lineId
                  ? {
                      ...item,
                      name: product.name,
                      slug: product.slug,
                      imageUrl: resolvedImage,
                      price: resolvedPrice,
                      quantity: Math.min(MAX_QUANTITY, item.quantity + amount),
                      variantId,
                      color: resolvedColor,
                      size: resolvedSize,
                    }
                  : item,
              ),
            };
          }

          const item: CartItem = {
            productId: product.id,
            name: product.name,
            slug: product.slug,
            imageUrl: resolvedImage,
            price: resolvedPrice,
            quantity: amount,
            variantId,
            color: resolvedColor,
            size: resolvedSize,
          };

          return { items: [...state.items, item] };
        }),

      removeItem: (lineId) =>
        set((state) => ({
          items: state.items.filter(
            (item) => cartLineId(item.productId, item.variantId) !== lineId,
          ),
        })),

      updateQuantity: (lineId, quantity) =>
        set((state) => {
          if (quantity <= 0) {
            return {
              items: state.items.filter(
                (item) => cartLineId(item.productId, item.variantId) !== lineId,
              ),
            };
          }

          return {
            items: state.items.map((item) =>
              cartLineId(item.productId, item.variantId) === lineId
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
        for (const item of items) merged.set(cartLineId(item.productId, item.variantId), item);
        for (const item of currentState.items) merged.set(cartLineId(item.productId, item.variantId), item);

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
