"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Eye, ShoppingBag, Zap } from "lucide-react";
import type { Product, ProductVariant } from "@/types";
import { useHydratedCart } from "@/store/cart";
import { categoryLabel, cn, discountedPrice, formatPKR, hasDiscount } from "@/lib/utils";
import ProductImage from "./ProductImage";
import ProductDetailModal from "./ProductDetailModal";

export interface ProductCardProps {
  product: Product;
  /** When provided, quick view is delegated to the parent (Storefront). */
  onQuickView?: (product: Product) => void;
  /** When provided, buy-now is delegated to the parent. */
  onBuyNow?: (product: Product, variant?: ProductVariant | null) => void;
}

export default function ProductCard({
  product,
  onQuickView,
  onBuyNow,
}: ProductCardProps) {
  const router = useRouter();
  const { hydrated, addItem } = useHydratedCart();
  const [added, setAdded] = useState(false);
  const [internalModalOpen, setInternalModalOpen] = useState(false);

  useEffect(() => {
    if (!added) return;
    const timer = window.setTimeout(() => setAdded(false), 1800);
    return () => window.clearTimeout(timer);
  }, [added]);

  const hasVariants = (product.variants?.length ?? 0) > 0;
  const defaultVariant = hasVariants
    ? (product.variants ?? []).find((v) => v.inStock) ?? (product.variants ?? [])[0] ?? null
    : null;
  const outOfStock = hasVariants ? !(product.variants ?? []).some((v) => v.inStock) : !product.inStock;
  const actionsDisabled = outOfStock || !hydrated;
  const basePrice = defaultVariant?.price ?? product.price;
  const displayPrice = discountedPrice(basePrice, product.discountPercent);
  const showDiscount = hasDiscount(product.discountPercent);
  const displayImage = defaultVariant?.imageUrl || product.imageUrl;

  function handleQuickView() {
    if (onQuickView) {
      onQuickView(product);
      return;
    }
    setInternalModalOpen(true);
  }

  function handleAddToCart() {
    if (actionsDisabled) return;
    if (hasVariants) {
      handleQuickView();
      return;
    }
    addItem({ product, quantity: 1, unitPrice: displayPrice });
    setAdded(true);
  }

  function handleBuyNow() {
    if (actionsDisabled) return;
    if (hasVariants) {
      handleQuickView();
      return;
    }
    if (onBuyNow) {
      onBuyNow(product);
      return;
    }
    addItem({ product, quantity: 1, unitPrice: displayPrice });
    router.push("/checkout");
  }

  return (
    <>
      <article className="card group flex h-full flex-col overflow-hidden transition-colors duration-200 hover:border-accent/60">
        <button
          type="button"
          onClick={handleQuickView}
          className="relative block w-full cursor-pointer overflow-hidden"
          aria-label={`Quick view ${product.name}`}
        >
          <ProductImage
            src={displayImage}
            alt={product.name}
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            containerClassName="aspect-square w-full"
            className="transition-transform duration-300 group-hover:scale-[1.03]"
          />
        </button>

        <div className="flex flex-1 flex-col gap-2.5 p-3 sm:p-4">
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <span className="badge border-accent/30 bg-accent/10 text-accent">
              {categoryLabel(product.category)}
            </span>
            <span
              className={cn(
                "badge",
                product.inStock
                  ? "border-emerald-400/40 bg-emerald-400/10 text-emerald-300"
                  : "border-red-400/40 bg-red-400/10 text-red-300",
              )}
            >
              {product.inStock ? "In Stock" : "Out of Stock"}
            </span>
          </div>

          <Link
            href={`/product/${product.slug}`}
            className="line-clamp-2 font-display text-sm font-extrabold uppercase leading-snug tracking-tight text-black transition-colors hover:text-accent sm:text-base"
          >
            {product.name}
          </Link>

          <p className="line-clamp-2 text-xs leading-relaxed text-muted">
            {product.description}
          </p>

          <div className="mt-auto pt-1">
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
              <p className="font-display text-xl font-extrabold text-accent sm:text-2xl">
                {formatPKR(displayPrice)}
                {hasVariants ? <span className="ml-1 text-xs font-semibold text-muted">from</span> : null}
              </p>
              {showDiscount ? (
                <span className="text-xs text-muted line-through">{formatPKR(basePrice)}</span>
              ) : null}
            </div>
            {showDiscount ? (
              <span className="mt-1 inline-flex rounded-md bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-300">
                -{product.discountPercent}% OFF
              </span>
            ) : null}
          </div>
          {hasVariants ? (
            <p className="text-[11px] text-muted">
              {product.variants?.length} option{(product.variants?.length ?? 0) === 1 ? "" : "s"} available
            </p>
          ) : null}

          <div className="space-y-2">
            <button
              type="button"
              onClick={handleAddToCart}
              disabled={actionsDisabled}
              className="btn-primary w-full"
            >
              {added ? (
                <Check className="h-4 w-4" aria-hidden="true" />
              ) : (
                <ShoppingBag className="h-4 w-4" aria-hidden="true" />
              )}
              {added ? "Added" : hasVariants ? "Choose options" : "Add to Cart"}
            </button>

            <button
              type="button"
              onClick={handleBuyNow}
              disabled={actionsDisabled}
              className="btn-secondary w-full"
            >
              <Zap className="h-4 w-4 text-accent" aria-hidden="true" />
              Buy Now
            </button>

            <button
              type="button"
              onClick={handleQuickView}
              className="btn-ghost w-full"
            >
              <Eye className="h-4 w-4" aria-hidden="true" />
              Quick details
            </button>
          </div>
        </div>
      </article>

      {internalModalOpen ? (
        <ProductDetailModal
          product={product}
          onClose={() => setInternalModalOpen(false)}
          onBuyNow={
            onBuyNow
              ? (item, variant) => {
                  setInternalModalOpen(false);
                  onBuyNow(item, variant);
                }
              : undefined
          }
        />
      ) : null}
    </>
  );
}
