"use client";

import { useCallback, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { PackageSearch, SlidersHorizontal } from "lucide-react";
import { CATEGORIES, CATEGORY_LABELS, type Category, type Product } from "@/types";
import { useUIStore, type SortOption } from "@/store/ui";
import { useHydratedCart } from "@/store/cart";
import { categoryLabel, cn } from "@/lib/utils";
import ProductCard from "./ProductCard";
import ProductDetailModal from "./ProductDetailModal";
import EmptyState from "./EmptyState";

export interface StorefrontProps {
  products: Product[];
}

const SORT_OPTIONS: Array<{ value: SortOption; label: string }> = [
  { value: "NEWEST", label: "Newest first" },
  { value: "PRICE_ASC", label: "Price: low to high" },
  { value: "PRICE_DESC", label: "Price: high to low" },
];

function timeValue(value: string | Date | undefined): number {
  if (!value) return 0;
  const time = new Date(value).getTime();
  return Number.isNaN(time) ? 0 : time;
}

export default function Storefront({ products }: StorefrontProps) {
  const router = useRouter();
  const { addItem } = useHydratedCart();

  const query = useUIStore((state) => state.query);
  const category = useUIStore((state) => state.category);
  const sort = useUIStore((state) => state.sort);
  const setQuery = useUIStore((state) => state.setQuery);
  const setCategory = useUIStore((state) => state.setCategory);
  const setSort = useUIStore((state) => state.setSort);

  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  const handleBuyNow = useCallback(
    (product: Product, variant?: any) => {
      const base = variant?.price ?? product.price;
      const pct = typeof product.discountPercent === "number" ? product.discountPercent : 0;
      const unitPrice = pct > 0 ? Math.round(base * (1 - pct / 100) * 100) / 100 : base;
      addItem({
        product,
        quantity: 1,
        unitPrice,
        variant: variant
          ? { id: variant.id, color: variant.color, size: variant.size, imageUrl: variant.imageUrl, price: variant.price }
          : null,
      });
      router.push("/checkout");
    },
    [addItem, router],
  );

  const filteredProducts = useMemo(() => {
    const term = query.trim().toLowerCase();

    const result = products.filter((product) => {
      if (category !== "ALL" && product.category !== category) return false;
      if (!term) return true;

      const haystack =
        `${product.name} ${product.description} ${categoryLabel(product.category)}`.toLowerCase();
      return haystack.includes(term);
    });

    const sorted = [...result];

    if (sort === "PRICE_ASC") {
      sorted.sort((a, b) => a.price - b.price);
    } else if (sort === "PRICE_DESC") {
      sorted.sort((a, b) => b.price - a.price);
    } else {
      sorted.sort((a, b) => timeValue(b.createdAt) - timeValue(a.createdAt));
    }

    return sorted;
  }, [products, query, category, sort]);

  const isFiltered = query.trim().length > 0 || category !== "ALL";

  function resetFilters() {
    setQuery("");
    setCategory("ALL");
  }

  function selectCategory(next: "ALL" | Category) {
    setCategory(next);
  }

  return (
    <section id="catalog" aria-labelledby="catalog-title" className="scroll-mt-24 pt-10">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-marker text-base text-accent">Shop the collection</p>
          <h2 id="catalog-title" className="section-title mt-1">
            Latest Arrivals
          </h2>
          <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-muted">
            Genuine smartphones, audio and accessories — filter by category or search for
            exactly what you need.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label
            htmlFor="catalog-sort"
            className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted"
          >
            <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
            Sort
          </label>
          <select
            id="catalog-sort"
            value={sort}
            onChange={(event) => setSort(event.target.value as SortOption)}
            className="input min-h-[44px] w-auto min-w-[11rem] cursor-pointer py-2 pr-8"
          >
            {SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value} className="bg-navy-800">
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div
        className="no-scrollbar -mx-4 mt-5 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0"
        role="group"
        aria-label="Filter by category"
      >
        <button
          type="button"
          onClick={() => selectCategory("ALL")}
          aria-pressed={category === "ALL"}
          className={cn(
            "inline-flex min-h-[44px] shrink-0 items-center rounded-full border px-4 py-2 text-sm font-semibold transition-colors",
            category === "ALL"
              ? "border-accent bg-accent text-white"
              : "border-hairline bg-navy-800 text-muted hover:border-accent/50 hover:text-black",
          )}
        >
          All Products
        </button>

        {CATEGORIES.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => selectCategory(item)}
            aria-pressed={category === item}
            className={cn(
              "inline-flex min-h-[44px] shrink-0 items-center rounded-full border px-4 py-2 text-sm font-semibold transition-colors",
              category === item
                ? "border-accent bg-accent text-white"
                : "border-hairline bg-navy-800 text-muted hover:border-accent/50 hover:text-black",
            )}
          >
            {CATEGORY_LABELS[item]}
          </button>
        ))}
      </div>

      <div className="mt-5 flex items-center justify-between gap-3">
        <p className="text-xs font-medium text-muted" aria-live="polite">
          Showing {filteredProducts.length} of {products.length}{" "}
          {products.length === 1 ? "product" : "products"}
          {query.trim() ? ` for “${query.trim()}”` : ""}
        </p>
        {isFiltered ? (
          <button
            type="button"
            onClick={resetFilters}
            className="text-xs font-semibold text-accent underline-offset-4 transition-colors hover:underline"
          >
            Clear filters
          </button>
        ) : null}
      </div>

      {filteredProducts.length === 0 ? (
        <EmptyState
          className="mt-6"
          icon={<PackageSearch className="h-6 w-6" />}
          title="No products found"
          description={
            products.length === 0
              ? "Our catalog is being restocked. Please check back shortly."
              : "Try a different keyword or category — we are adding new stock every week."
          }
          action={
            isFiltered ? (
              <button type="button" onClick={resetFilters} className="btn-primary">
                Clear filters
              </button>
            ) : null
          }
        />
      ) : (
        <div className="mt-5 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4">
          {filteredProducts.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              onQuickView={setSelectedProduct}
              onBuyNow={handleBuyNow}
            />
          ))}
        </div>
      )}

      {selectedProduct ? (
        <ProductDetailModal
          product={selectedProduct}
          onClose={() => setSelectedProduct(null)}
          onBuyNow={(product, variant) => {
            setSelectedProduct(null);
            handleBuyNow(product, variant);
          }}
        />
      ) : null}
    </section>
  );
}
