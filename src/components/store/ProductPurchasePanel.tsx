"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2, Minus, Plus, ShoppingBag, Zap } from "lucide-react";
import type { Product, ProductVariant } from "@/types";
import { useHydratedCart } from "@/store/cart";
import { cn, discountedPrice, formatPKR, hasDiscount } from "@/lib/utils";

const MAX_QUANTITY = 99;

export interface ProductPurchasePanelProps {
  product: Product;
  /** Optional override; used by Storefront so buy-now shares one handler. */
  onBuyNow?: (product: Product, variant?: ProductVariant | null) => void;
  /** Called after a successful add-to-cart (e.g. close a modal). */
  onAdded?: () => void;
  onVariantChange?: (variant: ProductVariant | null) => void;
  className?: string;
  compact?: boolean;
}

function variantLabel(variant: ProductVariant): string {
  return [variant.color, variant.size].filter(Boolean).join(" / ") || "Option";
}

export default function ProductPurchasePanel({
  product,
  onBuyNow,
  onAdded,
  onVariantChange,
  className,
  compact = false,
}: ProductPurchasePanelProps) {
  const router = useRouter();
  const { hydrated, addItem } = useHydratedCart();
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);

  const variants = product.variants ?? [];
  const hasVariants = variants.length > 0;
  const colors = useMemo(
    () => Array.from(new Set(variants.map((v) => v.color).filter((v): v is string => Boolean(v)))),
    [variants],
  );
  const sizes = useMemo(
    () => Array.from(new Set(variants.map((v) => v.size).filter((v): v is string => Boolean(v)))),
    [variants],
  );

  const [selectedColor, setSelectedColor] = useState<string | null>(colors[0] ?? null);
  const [selectedSize, setSelectedSize] = useState<string | null>(sizes[0] ?? null);

  const selectedVariant = useMemo(() => {
    if (!hasVariants) return null;
    return (
      variants.find((v) => {
        const colorOk = colors.length === 0 || v.color === selectedColor;
        const sizeOk = sizes.length === 0 || v.size === selectedSize;
        return colorOk && sizeOk;
      }) ??
      variants.find((v) => (colors.length === 0 || v.color === selectedColor)) ??
      variants[0] ??
      null
    );
  }, [hasVariants, variants, colors, sizes, selectedColor, selectedSize]);

  useEffect(() => {
    onVariantChange?.(selectedVariant);
  }, [selectedVariant, onVariantChange]);

  useEffect(() => {
    if (!added) return;
    const timer = window.setTimeout(() => setAdded(false), 1800);
    return () => window.clearTimeout(timer);
  }, [added]);

  const basePrice = selectedVariant?.price ?? product.price;
  const showDiscount = hasDiscount(product.discountPercent);
  const displayPrice = discountedPrice(basePrice, product.discountPercent);
  const outOfStock = hasVariants ? !selectedVariant?.inStock : !product.inStock;
  const needsColor = colors.length > 0 && !selectedColor;
  const needsSize = sizes.length > 0 && !selectedSize;
  const disabled = outOfStock || !hydrated || needsColor || needsSize;

  function handleAddToCart() {
    if (disabled) return;
    addItem({
      product,
      quantity,
      variant: selectedVariant
        ? {
            id: selectedVariant.id,
            color: selectedVariant.color,
            size: selectedVariant.size,
            imageUrl: selectedVariant.imageUrl,
            price: displayPrice,
          }
        : null,
    });
    setAdded(true);
    onAdded?.();
  }

  function handleBuyNow() {
    if (disabled) return;
    if (onBuyNow) {
      onBuyNow(product, selectedVariant);
      return;
    }
    addItem({
      product,
      quantity,
      variant: selectedVariant
        ? {
            id: selectedVariant.id,
            color: selectedVariant.color,
            size: selectedVariant.size,
            imageUrl: selectedVariant.imageUrl,
            price: displayPrice,
          }
        : null,
    });
    router.push("/checkout");
  }

  const showPrice = hasVariants;

  return (
    <div className={cn("space-y-4", className)}>
      {showPrice ? (
        <div>
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
            <p className="font-display text-2xl font-extrabold text-accent sm:text-3xl">
              {formatPKR(displayPrice)}
            </p>
            {showDiscount ? (
              <span className="text-sm text-muted line-through">{formatPKR(basePrice)}</span>
            ) : null}
          </div>
          {showDiscount ? (
            <span className="mt-1 inline-flex rounded-md bg-emerald-500/15 px-1.5 py-0.5 text-[11px] font-semibold text-emerald-300">
              -{product.discountPercent}% OFF
            </span>
          ) : null}
        </div>
      ) : null}

      {colors.length > 0 ? (
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">Colour</p>
          <div className="flex flex-wrap gap-2">
            {colors.map((color) => {
              const selected = selectedColor === color;
              const available = variants.some(
                (v) => v.color === color && (sizes.length === 0 || v.size === selectedSize ? v.inStock : true),
              );
              return (
                <button
                  key={color}
                  type="button"
                  onClick={() => setSelectedColor(color)}
                  className={cn(
                    "min-h-[40px] rounded-lg border px-3 py-2 text-sm font-medium transition-colors",
                    selected
                      ? "border-accent bg-accent/10 text-black"
                      : "border-hairline bg-white/70 text-muted hover:border-black/20 hover:text-black",
                    !available && !selected && "opacity-60",
                  )}
                  aria-pressed={selected}
                >
                  {color}
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      {sizes.length > 0 ? (
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">Size</p>
          <div className="flex flex-wrap gap-2">
            {sizes.map((size) => {
              const selected = selectedSize === size;
              const match = variants.find(
                (v) => v.size === size && (colors.length === 0 || v.color === selectedColor),
              );
              const available = match ? match.inStock : false;
              return (
                <button
                  key={size}
                  type="button"
                  onClick={() => setSelectedSize(size)}
                  className={cn(
                    "min-h-[40px] rounded-lg border px-3 py-2 text-sm font-medium transition-colors",
                    selected
                      ? "border-accent bg-accent/10 text-black"
                      : "border-hairline bg-white/70 text-muted hover:border-black/20 hover:text-black",
                    !available && "opacity-60",
                  )}
                  aria-pressed={selected}
                >
                  {size}
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      {hasVariants && selectedVariant ? (
        <p className="text-xs text-muted">
          Selected: <span className="font-medium text-black">{variantLabel(selectedVariant)}</span>
          {!selectedVariant.inStock ? <span className="ml-2 text-red-300">(Out of stock)</span> : null}
        </p>
      ) : null}

      <div className="flex flex-wrap items-center gap-3">
        <span className="text-xs font-semibold uppercase tracking-wide text-muted">
          Quantity
        </span>
        <div className="inline-flex items-center rounded-lg border border-hairline bg-white/80">
          <button
            type="button"
            onClick={() => setQuantity((value) => Math.max(1, value - 1))}
            disabled={quantity <= 1 || outOfStock}
            className="grid h-11 w-11 place-items-center rounded-l-lg text-black transition-colors hover:bg-black/5 disabled:cursor-not-allowed disabled:opacity-40"
            aria-label="Decrease quantity"
          >
            <Minus className="h-4 w-4" aria-hidden="true" />
          </button>
          <span
            className="grid h-11 min-w-[3rem] place-items-center border-x border-hairline px-2 text-sm font-semibold text-black"
            aria-live="polite"
          >
            {quantity}
          </span>
          <button
            type="button"
            onClick={() => setQuantity((value) => Math.min(MAX_QUANTITY, value + 1))}
            disabled={quantity >= MAX_QUANTITY || outOfStock}
            className="grid h-11 w-11 place-items-center rounded-r-lg text-black transition-colors hover:bg-black/5 disabled:cursor-not-allowed disabled:opacity-40"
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
          {hasVariants
            ? "This selected variant is currently out of stock. Please choose another option."
            : "This product is currently out of stock. Contact us on WhatsApp for restock updates."}
        </p>
      ) : null}
    </div>
  );
}
