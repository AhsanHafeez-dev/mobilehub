"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2, Minus, Plus, ShoppingBag, Zap } from "lucide-react";
import type { Product } from "@/types";
import { useHydratedCart } from "@/store/cart";
import { cn } from "@/lib/utils";

const MAX_QUANTITY = 99;

export interface ProductPurchasePanelProps {
  product: Product;
  /** Optional override; used by Storefront so buy-now shares one handler. */
  onBuyNow?: (product: Product) => void;
  /** Called after a successful add-to-cart (e.g. close a modal). */
  onAdded?: () => void;
  className?: string;
  compact?: boolean;
}

export default function ProductPurchasePanel({
  product,
  onBuyNow,
  onAdded,
  className,
  compact = false,
}: ProductPurchasePanelProps) {
  const router = useRouter();
  const { hydrated, addItem } = useHydratedCart();
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);

  useEffect(() => {
    if (!added) return;
    const timer = window.setTimeout(() => setAdded(false), 1800);
    return () => window.clearTimeout(timer);
  }, [added]);

  const outOfStock = !product.inStock;
  const disabled = outOfStock || !hydrated;

  function handleAddToCart() {
    if (disabled) return;
    addItem(product, quantity);
    setAdded(true);
    onAdded?.();
  }

  function handleBuyNow() {
    if (disabled) return;
    if (onBuyNow) {
      onBuyNow(product);
      return;
    }
    addItem(product, quantity);
    router.push("/checkout");
  }

  return (
    <div className={cn("space-y-4", className)}>
      <div className="flex flex-wrap items-center gap-3">
        <span className="text-xs font-semibold uppercase tracking-wide text-muted">
          Quantity
        </span>
        <div className="inline-flex items-center rounded-lg border border-hairline bg-navy-950/60">
          <button
            type="button"
            onClick={() => setQuantity((value) => Math.max(1, value - 1))}
            disabled={quantity <= 1 || outOfStock}
            className="grid h-11 w-11 place-items-center rounded-l-lg text-white transition-colors hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-40"
            aria-label="Decrease quantity"
          >
            <Minus className="h-4 w-4" aria-hidden="true" />
          </button>
          <span
            className="grid h-11 min-w-[3rem] place-items-center border-x border-hairline px-2 text-sm font-semibold text-white"
            aria-live="polite"
          >
            {quantity}
          </span>
          <button
            type="button"
            onClick={() => setQuantity((value) => Math.min(MAX_QUANTITY, value + 1))}
            disabled={quantity >= MAX_QUANTITY || outOfStock}
            className="grid h-11 w-11 place-items-center rounded-r-lg text-white transition-colors hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-40"
            aria-label="Increase quantity"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {!hydrated ? (
          <span className="inline-flex items-center gap-1.5 text-xs text-muted">
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            Loading cart…
          </span>
        ) : null}
      </div>

      <div className={cn("grid gap-2", compact ? "grid-cols-1" : "sm:grid-cols-2")}>
        <button
          type="button"
          onClick={handleAddToCart}
          disabled={disabled}
          className="btn-primary w-full"
        >
          {added ? (
            <Check className="h-4 w-4" aria-hidden="true" />
          ) : (
            <ShoppingBag className="h-4 w-4" aria-hidden="true" />
          )}
          {added ? "Added to cart" : "Add to Cart"}
        </button>

        <button
          type="button"
          onClick={handleBuyNow}
          disabled={disabled}
          className="btn-secondary w-full"
        >
          <Zap className="h-4 w-4 text-accent" aria-hidden="true" />
          Buy Now
        </button>
      </div>

      {outOfStock ? (
        <p className="rounded-lg border border-red-400/30 bg-red-400/10 px-3 py-2 text-xs font-medium text-red-300">
          This product is currently out of stock. Contact us on WhatsApp for restock
          updates.
        </p>
      ) : null}
    </div>
  );
}
