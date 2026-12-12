"use client";

import { useEffect, useState } from "react";
import type { KeyboardEvent as ReactKeyboardEvent } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Menu, Search, ShoppingBag, X } from "lucide-react";
import { CATEGORIES, CATEGORY_LABELS, type Category, type CategoryRecord } from "@/types";
import { useUIStore } from "@/store/ui";
import { useCartStore } from "@/store/cart";
import { cn } from "@/lib/utils";
import BrandLogo from "./BrandLogo";

type CategoryFilter = "ALL" | string;

export default function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const query = useUIStore((state) => state.query);
  const setQuery = useUIStore((state) => state.setQuery);
  const category = useUIStore((state) => state.category);
  const setCategory = useUIStore((state) => state.setCategory);
  const openCart = useUIStore((state) => state.openCart);
  const items = useCartStore((state) => state.items);
  const [mounted, setMounted] = useState(false);
  const itemCount = mounted ? items.reduce((total, item) => total + item.quantity, 0) : 0;
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [categories, setCategories] = useState<CategoryRecord[]>(
    CATEGORIES.map((slug, i) => ({ id: slug, name: CATEGORY_LABELS[slug], slug, sortOrder: i * 10 }))
  );

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const res = await fetch("/api/categories", { cache: "no-store" });
        const data = await res.json().catch(() => ({}));
        if (!active || !res.ok || !Array.isArray((data as any).categories)) return;
        const next = (data as any).categories as CategoryRecord[];
        if (next.length > 0) setCategories(next);
      } catch {}
    };
    void load();
    const onFocus = () => { void load(); };
    window.addEventListener("focus", onFocus);
    window.addEventListener("categories-updated", onFocus as EventListener);
    return () => { active = false; window.removeEventListener("focus", onFocus); window.removeEventListener("categories-updated", onFocus as EventListener); };
  }, []);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => { if (e.key === "Escape") setMobileMenuOpen(false); };
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => { window.removeEventListener("keydown", onKeyDown); document.body.style.overflow = prev; };
  }, [mobileMenuOpen]);

  useEffect(() => {
    if (window.location.hash !== "#catalog") return;
    const frame = window.requestAnimationFrame(() => {
      document.getElementById("catalog")?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [pathname]);

  const normCat = (v: string) => (v || "").trim().toUpperCase().replace(/-/g, "_");
  function goToCatalog(nextCategory: CategoryFilter) {
    setCategory(nextCategory.trim());
    setMobileMenuOpen(false);
    if (pathname === "/") {
      document.getElementById("catalog")?.scrollIntoView({ behavior: "smooth", block: "start" });
    } else {
      router.push("/#catalog");
    }
  }

  function handleSearchKeyDown(event: ReactKeyboardEvent<HTMLInputElement>) {
    if (event.key !== "Enter") return;
    event.preventDefault();
    setMobileMenuOpen(false);
    if (pathname === "/") {
      document.getElementById("catalog")?.scrollIntoView({ behavior: "smooth", block: "start" });
    } else {
      router.push("/#catalog");
    }
  }

  return (
    <>
      <header className="sticky top-0 z-[100] border-b border-hairline bg-white/95 backdrop-blur-xl">
        <div className="mx-auto flex h-16 w-full max-w-7xl items-center gap-2 px-3 sm:h-20 sm:gap-3 sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-hairline bg-white text-black transition-colors hover:border-accent/50 hover:text-accent"
            aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-menu"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
          </button>

          <Link
            href="/"
            className="hidden shrink-0 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-white md:inline-flex"
            aria-label="Go to homepage"
          >
            <BrandLogo />
          </Link>

          <div className="relative min-w-0 flex-1">
            <label htmlFor="store-search" className="sr-only">Search products</label>
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden="true" />
            <input
              id="store-search"
              type="text"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={handleSearchKeyDown}
              placeholder="Search products..."
              className="input h-11 w-full py-2 pl-9 pr-9"
              autoComplete="off"
            />
            {query ? (
              <button
                type="button"
                onClick={() => setQuery("")}
                className="absolute right-1 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-md text-muted transition-colors hover:text-black"
                aria-label="Clear search"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            ) : null}
          </div>

          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              openCart();
            }}
            className="relative inline-flex h-11 min-w-[44px] shrink-0 items-center justify-center rounded-lg border border-hairline bg-white px-2.5 text-black transition-colors hover:border-accent/60 hover:text-accent"
            aria-label={`Open cart${itemCount > 0 ? `, ${itemCount} items` : ""}`}
          >
            <ShoppingBag className="h-5 w-5" aria-hidden="true" />
            {itemCount > 0 ? (
              <span className="absolute -right-1.5 -top-1.5 grid h-5 min-w-[1.25rem] place-items-center rounded-full bg-accent px-1 text-[11px] font-bold text-white">
                {itemCount > 99 ? "99+" : itemCount}
              </span>
            ) : null}
          </button>
        </div>
      </header>

      {mobileMenuOpen ? (
        <div className="fixed inset-0 z-[200]" role="dialog" aria-modal="true" aria-label="Menu">
          <button
            type="button"
            className="absolute inset-0 bg-black/40"
            aria-label="Close menu"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside id="mobile-menu" className="category-drawer-panel absolute inset-y-0 left-0 z-10 flex w-[min(20rem,85vw)] flex-col border-r border-hairline bg-white text-black shadow-2xl">
            <div className="flex items-center justify-between border-b border-hairline bg-white px-4 py-4">
              <div>
                <p className="font-marker text-base text-accent">Browse</p>
                <h2 className="text-base font-semibold text-black">Categories</h2>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-hairline bg-white text-muted hover:text-black"
                aria-label="Close menu"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <nav className="flex-1 overflow-y-auto bg-white px-3 py-3" aria-label="Product categories">
              <div className="mb-3">
                <Link href="/products" onClick={() => setMobileMenuOpen(false)} className="flex min-h-[44px] w-full items-center rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-black hover:bg-black/[0.05]">
                  All Products Page
                </Link>
              </div>
              <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">Filter by category</p>
              <div className="flex flex-col gap-1.5">
                <button
                  type="button"
                  onClick={() => goToCatalog("ALL")}
                  aria-pressed={normCat(category) === "ALL"}
                  className={cn(
                    "flex min-h-[44px] w-full items-center rounded-xl px-3 py-2.5 text-left text-sm font-semibold transition-colors",
                    normCat(category) === "ALL" ? "bg-accent text-white" : "bg-white text-black hover:bg-black/[0.05]",
                  )}
                >
                  All Products
                </button>
                {categories.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => goToCatalog(item.slug)}
                    aria-pressed={normCat(category) === normCat(item.slug)}
                    className={cn(
                      "flex min-h-[44px] w-full items-center rounded-xl px-3 py-2.5 text-left text-sm font-semibold transition-colors",
                      normCat(category) === normCat(item.slug) ? "bg-accent text-white" : "bg-white text-black hover:bg-black/[0.05]",
                    )}
                  >
                    {item.name}
                  </button>
                ))}
              </div>
            </nav>

            <div className="border-t border-hairline bg-white p-3">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  openCart();
                }}
                className="btn-secondary w-full justify-center"
              >
                <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                View Cart{itemCount > 0 ? ` (${itemCount})` : ""}
              </button>
            </div>
          </aside>
        </div>
      ) : null}
    </>
  );
}
