"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { PackageSearch, SlidersHorizontal } from "lucide-react";
import { CATEGORIES, CATEGORY_LABELS, type CategoryRecord, type Product } from "@/types";
import { useUIStore, type SortOption } from "@/store/ui";
import { useHydratedCart } from "@/store/cart";
import { categoryLabel, cn } from "@/lib/utils";
import ProductCard from "./ProductCard";
import ProductDetailModal from "./ProductDetailModal";
import EmptyState from "./EmptyState";

export interface StorefrontProps {
  products: Product[];
  categories?: CategoryRecord[];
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

export default function Storefront({ products, categories: initialCategories }: StorefrontProps) {
  const router = useRouter();
  const { addItem } = useHydratedCart();

  const query = useUIStore((state) => state.query);
  const category = useUIStore((state) => state.category);
  const sort = useUIStore((state) => state.sort);
  const setQuery = useUIStore((state) => state.setQuery);
  const setCategory = useUIStore((state) => state.setCategory);
  const setSort = useUIStore((state) => state.setSort);

  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [categoryDrawerOpen, setCategoryDrawerOpen] = useState(false);

  useEffect(() => {
    if (!categoryDrawerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => { if (e.key === "Escape") setCategoryDrawerOpen(false); };
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => { window.removeEventListener("keydown", onKeyDown); document.body.style.overflow = prev; };
  }, [categoryDrawerOpen]);
  const [categories, setCategories] = useState<CategoryRecord[]>(
    (initialCategories && initialCategories.length > 0)
      ? initialCategories
      : CATEGORIES.map((slug, i) => ({ id: slug, name: CATEGORY_LABELS[slug], slug, sortOrder: i * 10 }))
  );
  useEffect(() => {
    if (initialCategories && initialCategories.length > 0) setCategories(initialCategories);
  }, [initialCategories]);
  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const res = await fetch('/api/categories', { cache: 'no-store' });
        const data = await res.json().catch(() => ({}));
        if (!active || !res.ok || !Array.isArray((data as any).categories)) return;
        const next = (data as any).categories as CategoryRecord[];
        if (next.length > 0) setCategories(next);
      } catch {}
    };
    void load();
    const onFocus = () => { void load(); };
    window.addEventListener('focus', onFocus);
    return () => { active = false; window.removeEventListener('focus', onFocus); };
  }, []);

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

  const normCat = (v: string) => (v || "").trim().toUpperCase().replace(/-/g, "_");
  const normalizedSelectedCategory = normCat(category);
  const filteredProducts = useMemo(() => {
    const term = query.trim().toLowerCase();

    const result = products.filter((product) => {
      const productCategory = normCat(product.category || "");
      if (normalizedSelectedCategory !== "ALL" && productCategory !== normalizedSelectedCategory) return false;
      if (!term) return true;

      const categoryName =
        categories.find((c) => normCat(c.slug) === productCategory)?.name ||
        categoryLabel(product.category);
      const haystack = `${product.name} ${product.description} ${categoryName}`.toLowerCase();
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
  }, [products, query, normalizedSelectedCategory, sort, categories]);

  const isFiltered = query.trim().length > 0 || category !== "ALL";

  function resetFilters() {
    setQuery("");
    setCategory("ALL");
  }

  function selectCategory(next: string) {
    setCategory(next.trim());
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

      <div className="mt-5">
        <button
          type="button"
          onClick={() => setCategoryDrawerOpen(true)}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-hairline bg-navy-800 px-4 py-2 text-sm font-semibold text-black transition-colors hover:border-accent/50"
          aria-haspopup="dialog"
          aria-expanded={categoryDrawerOpen}
          aria-controls="category-drawer"
        >
          <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><line x1="4" y1="6" x2="20" y2="6"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="18" x2="20" y2="18"/></svg>
          <span>Categories</span>
          <span className="ml-1 rounded-full bg-black/5 px-2 py-0.5 text-xs font-medium text-muted">
            {normalizedSelectedCategory === "ALL" ? "All Products" : (categories.find((c) => c.slug.toUpperCase() === normalizedSelectedCategory)?.name || categoryLabel(category))}
          </span>
        </button>
      </div>

      {categoryDrawerOpen ? (
        <div className="fixed inset-0 z-[200]" role="dialog" aria-modal="true" aria-label="Categories" id="category-drawer">
          <button
            type="button"
            className="absolute inset-0 bg-black/35"
            aria-label="Close categories"
            onClick={() => setCategoryDrawerOpen(false)}
          />
          <aside className="category-drawer-panel absolute inset-y-0 left-0 z-10 flex w-[min(20rem,85vw)] flex-col border-r border-hairline bg-white text-black shadow-2xl">
            <div className="flex items-center justify-between border-b border-hairline bg-white px-4 py-4">
              <div>
                <p className="font-marker text-base text-accent">Browse</p>
                <h3 className="text-base font-semibold text-black">Categories</h3>
              </div>
              <button
                type="button"
                onClick={() => setCategoryDrawerOpen(false)}
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-hairline text-muted hover:text-black"
                aria-label="Close categories"
              >
                <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto bg-white px-3 py-3" aria-label="Product categories">
              <div className="flex flex-col gap-1.5">
                <button
                  type="button"
                  onClick={() => { selectCategory("ALL"); setCategoryDrawerOpen(false); }}
                  aria-pressed={normalizedSelectedCategory === "ALL"}
                  className={cn(
                    "flex min-h-[44px] w-full items-center rounded-xl px-3 py-2.5 text-left text-sm font-semibold transition-colors",
                    normalizedSelectedCategory === "ALL"
                      ? "bg-accent text-white"
                      : "bg-white text-black hover:bg-black/[0.05]",
                  )}
                >
                  All Products
                </button>
                {categories.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => { selectCategory(item.slug); setCategoryDrawerOpen(false); }}
                    aria-pressed={normalizedSelectedCategory === normCat(item.slug)}
                    className={cn(
                      "flex min-h-[44px] w-full items-center rounded-xl px-3 py-2 text-left text-sm font-semibold transition-colors",
                      normalizedSelectedCategory === normCat(item.slug)
                        ? "bg-accent text-white"
                        : "bg-white text-black hover:bg-black/[0.05]",
                    )}
                  >
                    {item.name}
                  </button>
                ))}
              </div>
            </nav>
          </aside>
        </div>
      ) : null}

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
