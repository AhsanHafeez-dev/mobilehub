"use client";

import { useEffect, useState } from "react";
import type { KeyboardEvent as ReactKeyboardEvent } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Menu, Search, ShoppingBag, X } from "lucide-react";
import { CATEGORIES, CATEGORY_LABELS, type Category } from "@/types";
import { useUIStore } from "@/store/ui";
import { useCartStore } from "@/store/cart";
import { cn } from "@/lib/utils";
import BrandLogo from "./BrandLogo";

type CategoryFilter = "ALL" | Category;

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

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (window.location.hash !== "#catalog") return;
    const frame = window.requestAnimationFrame(() => {
      document.getElementById("catalog")?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [pathname]);

  function goToCatalog(nextCategory: CategoryFilter) {
    setCategory(nextCategory);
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

      {mobileMenuOpen ? (
        <div id="mobile-menu" className="border-t border-hairline bg-white px-4 py-4 shadow-card">
          <div className="mx-auto w-full max-w-7xl">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted">Categories</p>
            <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
              <button
                type="button"
                onClick={() => goToCatalog("ALL")}
                aria-pressed={category === "ALL"}
                className={cn(
                  "min-h-[44px] rounded-lg border px-3 py-2 text-left text-sm font-semibold transition-colors",
                  category === "ALL" ? "border-accent bg-accent text-white" : "border-hairline bg-white text-black hover:border-accent/50",
                )}
              >
                All Products
              </button>
              {CATEGORIES.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => goToCatalog(item)}
                  aria-pressed={category === item}
                  className={cn(
                    "min-h-[44px] rounded-lg border px-3 py-2 text-left text-sm font-semibold transition-colors",
                    category === item ? "border-accent bg-accent text-white" : "border-hairline bg-white text-black hover:border-accent/50",
                  )}
                >
                  {CATEGORY_LABELS[item]}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                openCart();
              }}
              className="btn-secondary mt-4 w-full sm:w-auto"
            >
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
              View Cart{itemCount > 0 ? ` (${itemCount})` : ""}
            </button>
          </div>
        </div>
      ) : null}
    </header>
  );
}
