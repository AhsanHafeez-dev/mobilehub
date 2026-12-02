"use client";

import { useEffect, useState } from "react";
import type { KeyboardEvent as ReactKeyboardEvent } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Menu, Search, ShoppingBag, X } from "lucide-react";
import { CATEGORIES, CATEGORY_LABELS, type Category } from "@/types";
import { useUIStore } from "@/store/ui";
import { useHydratedCart } from "@/store/cart";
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
  const { itemCount } = useHydratedCart();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (window.location.hash !== "#catalog") return;

    const frame = window.requestAnimationFrame(() => {
      document
        .getElementById("catalog")
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    });

    return () => window.cancelAnimationFrame(frame);
  }, [pathname]);

  function goToCatalog(nextCategory: CategoryFilter) {
    setCategory(nextCategory);
    setMobileMenuOpen(false);

    if (pathname === "/") {
      document
        .getElementById("catalog")
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    } else {
      router.push("/#catalog");
    }
  }

  function handleSearchKeyDown(event: ReactKeyboardEvent<HTMLInputElement>) {
    if (event.key !== "Enter") return;
    event.preventDefault();
    setMobileMenuOpen(false);

    if (pathname === "/") {
      document
        .getElementById("catalog")
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    } else {
      router.push("/#catalog");
    }
  }

  return (
    <header className="sticky top-0 z-40 border-b border-hairline bg-navy-950/90 backdrop-blur-xl">
      <div className="mx-auto flex h-16 w-full max-w-7xl items-center gap-3 px-4 sm:h-20 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={() => setMobileMenuOpen((open) => !open)}
          className="grid h-11 w-11 shrink-0 place-items-center rounded-lg border border-hairline bg-navy-800 text-white transition-colors hover:border-accent/50 hover:text-accent lg:hidden"
          aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
          aria-expanded={mobileMenuOpen}
          aria-controls="mobile-menu"
        >
          {mobileMenuOpen ? (
            <X className="h-5 w-5" aria-hidden="true" />
          ) : (
            <Menu className="h-5 w-5" aria-hidden="true" />
          )}
        </button>

        <Link
          href="/"
          className="shrink-0 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-navy-950"
          aria-label="Go to homepage"
        >
          <BrandLogo />
        </Link>

        <nav
          aria-label="Product categories"
          className="no-scrollbar ml-1 hidden min-w-0 flex-1 overflow-x-auto lg:flex"
        >
          <ul className="flex items-center gap-0.5">
            <li>
              <button
                type="button"
                onClick={() => goToCatalog("ALL")}
                aria-pressed={category === "ALL"}
                className={cn(
                  "whitespace-nowrap rounded-lg px-2.5 py-2 text-[11px] font-semibold uppercase tracking-wide transition-colors",
                  category === "ALL"
                    ? "bg-accent/15 text-accent"
                    : "text-muted hover:bg-white/5 hover:text-white",
                )}
              >
                All Products
              </button>
            </li>
            {CATEGORIES.map((item) => (
              <li key={item}>
                <button
                  type="button"
                  onClick={() => goToCatalog(item)}
                  aria-pressed={category === item}
                  className={cn(
                    "whitespace-nowrap rounded-lg px-2.5 py-2 text-[11px] font-semibold uppercase tracking-wide transition-colors",
                    category === item
                      ? "bg-accent/15 text-accent"
                      : "text-muted hover:bg-white/5 hover:text-white",
                  )}
                >
                  {CATEGORY_LABELS[item]}
                </button>
              </li>
            ))}
          </ul>
        </nav>

        <div className="relative hidden w-56 shrink-0 xl:block">
          <label htmlFor="store-search" className="sr-only">
            Search products
          </label>
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
            aria-hidden="true"
          />
          <input
            id="store-search"
            type="text"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={handleSearchKeyDown}
            placeholder="Search products…"
            className="input py-2 pl-9 pr-9"
            autoComplete="off"
          />
          {query ? (
            <button
              type="button"
              onClick={() => setQuery("")}
              className="absolute right-1 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-md text-muted transition-colors hover:text-white"
              aria-label="Clear search"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : null}
        </div>

        <button
          type="button"
          onClick={openCart}
          className="relative ml-auto grid h-11 min-w-[44px] shrink-0 place-items-center rounded-lg border border-hairline bg-navy-800 px-2.5 text-white transition-colors hover:border-accent/60 hover:text-accent xl:ml-0"
          aria-label={`Open cart${itemCount > 0 ? `, ${itemCount} items` : ""}`}
        >
          <ShoppingBag className="h-5 w-5" aria-hidden="true" />
          {itemCount > 0 ? (
            <span className="absolute -right-1.5 -top-1.5 grid h-5 min-w-[1.25rem] place-items-center rounded-full bg-accent px-1 text-[11px] font-bold text-navy-950">
              {itemCount > 99 ? "99+" : itemCount}
            </span>
          ) : null}
        </button>
      </div>

      {mobileMenuOpen ? (
        <div
          id="mobile-menu"
          className="overlay-animate border-t border-hairline bg-navy-950/95 px-4 py-4 lg:hidden"
        >
          <div className="relative">
            <label htmlFor="mobile-store-search" className="sr-only">
              Search products
            </label>
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
              aria-hidden="true"
            />
            <input
              id="mobile-store-search"
              type="text"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={handleSearchKeyDown}
              placeholder="Search products…"
              className="input py-2 pl-9 pr-9"
              autoComplete="off"
            />
            {query ? (
              <button
                type="button"
                onClick={() => setQuery("")}
                className="absolute right-1 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-md text-muted transition-colors hover:text-white"
                aria-label="Clear search"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            ) : null}
          </div>

          <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-muted">
            Categories
          </p>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => goToCatalog("ALL")}
              aria-pressed={category === "ALL"}
              className={cn(
                "min-h-[44px] rounded-lg border px-3 py-2 text-left text-sm font-semibold transition-colors",
                category === "ALL"
                  ? "border-accent bg-accent text-navy-950"
                  : "border-hairline bg-navy-800 text-white hover:border-accent/50",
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
                  category === item
                    ? "border-accent bg-accent text-navy-950"
                    : "border-hairline bg-navy-800 text-white hover:border-accent/50",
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
            className="btn-secondary mt-4 w-full"
          >
            <ShoppingBag className="h-4 w-4" aria-hidden="true" />
            View Cart{itemCount > 0 ? ` (${itemCount})` : ""}
          </button>
        </div>
      ) : null}
    </header>
  );
}
