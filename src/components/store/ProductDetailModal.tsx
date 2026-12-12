"use client";

import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import type { Product, ProductVariant } from "@/types";
import { categoryLabel, cn, discountedPrice, formatPKR, hasDiscount } from "@/lib/utils";
import ProductImage from "./ProductImage";
import ProductPurchasePanel from "./ProductPurchasePanel";

export interface ProductDetailModalProps {
  product: Product;
  onClose: () => void;
  onBuyNow?: (product: Product, variant?: ProductVariant | null) => void;
}

export default function ProductDetailModal({
  product,
  onClose,
  onBuyNow,
}: ProductDetailModalProps) {
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        onCloseRef.current();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | null>(null);
  const displayImage = selectedVariant?.imageUrl || product.imageUrl;
  const basePrice = selectedVariant?.price ?? product.price;
  const showDiscount = hasDiscount(product.discountPercent);
  const displayPrice = discountedPrice(basePrice, product.discountPercent);
  const displayInStock = (product.variants?.length ?? 0) > 0
    ? Boolean(selectedVariant?.inStock)
    : product.inStock;

  const specs = [
    { label: "Category", value: categoryLabel(product.category) },
    { label: "Availability", value: displayInStock ? "In stock" : "Out of stock" },
    { label: "Price", value: formatPKR(displayPrice) },
    { label: "Product code", value: product.slug.toUpperCase() },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-6">
      <div
        className="overlay-animate absolute inset-0 bg-navy-950/85 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="product-modal-title"
        className="modal-animate relative z-10 max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-t-2xl border border-hairline bg-navy-800 shadow-2xl sm:rounded-2xl"
      >
        <button
          ref={closeButtonRef}
          type="button"
          onClick={onClose}
          className="absolute right-3 top-3 z-20 grid h-11 w-11 place-items-center rounded-full border border-hairline bg-white/90 text-black transition-colors hover:border-accent/60 hover:text-accent"
          aria-label="Close product details"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>

        <div className="grid gap-0 sm:grid-cols-2">
          <div className="relative">
            <ProductImage
              src={displayImage}
              alt={product.name}
              sizes="(max-width: 640px) 100vw, 384px"
              containerClassName="aspect-square w-full sm:h-full"
            />
            <div className="absolute bottom-3 left-3 flex flex-wrap gap-2">
              <span className="badge border-accent/40 bg-white/90 text-accent backdrop-blur">
                {categoryLabel(product.category)}
              </span>
              <span
                className={cn(
                  "badge backdrop-blur",
                  displayInStock
                    ? "border-emerald-400/40 bg-emerald-400/10 text-emerald-300"
                    : "border-red-400/40 bg-red-400/10 text-red-300",
                )}
              >
                {displayInStock ? "In Stock" : "Out of Stock"}
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-4 p-5 sm:p-6">
            <div className="pr-10">
              <p className="font-marker text-base text-accent">Quick look</p>
              <h2
                id="product-modal-title"
                className="mt-1 font-display text-xl font-extrabold uppercase leading-tight tracking-tight text-black sm:text-2xl"
              >
                {product.name}
              </h2>
            </div>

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

            <p className="text-sm leading-relaxed text-muted">{product.description}</p>

            <dl className="grid gap-2 rounded-xl border border-hairline bg-white/70 p-3 text-sm">
              {specs.map((spec) => (
                <div key={spec.label} className="flex items-start justify-between gap-4">
                  <dt className="text-muted">{spec.label}</dt>
                  <dd className="text-right font-medium text-black">{spec.value}</dd>
                </div>
              ))}
            </dl>

            <ProductPurchasePanel
              product={product}
              onBuyNow={onBuyNow}
              onVariantChange={setSelectedVariant}
              compact
              className="mt-auto"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
