"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ExternalLink,
  LayoutDashboard,
  Menu,
  Package,
  Shapes,
  ShoppingCart,
  Smartphone,
  Store,
  X,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { LogoutButton } from "@/components/admin/LogoutButton";

const STORE_NAME = process.env.NEXT_PUBLIC_STORE_NAME?.trim() || "Mobile Hub";

type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  exact?: boolean;
  external?: boolean;
  dividerBefore?: boolean;
};

const NAV_ITEMS: NavItem[] = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { href: "/admin/products", label: "Products", icon: Package },
  { href: "/admin/categories", label: "Categories", icon: Shapes },
  { href: "/admin/orders", label: "Orders", icon: ShoppingCart },
  {
    href: "/",
    label: "View Store",
    icon: Store,
    external: true,
    dividerBefore: true,
  },
];

function isActive(pathname: string, item: NavItem): boolean {
  if (item.external) return false;
  if (item.exact) return pathname === item.href;
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}

function NavLinks({
  pathname,
  onNavigate,
}: {
  pathname: string;
  onNavigate?: () => void;
}) {
  return (
    <nav aria-label="Admin sections" className="flex-1 space-y-1 overflow-y-auto p-3">
      {NAV_ITEMS.map((item) => {
        const active = isActive(pathname, item);
        const Icon = item.icon;
        const linkClassName = cn(
          "group flex min-h-[44px] items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/40",
          active
            ? "bg-accent/15 text-accent shadow-[inset_0_0_0_1px_rgba(0,0,0,0.15)]"
            : "text-muted hover:bg-black/5 hover:text-black",
        );

        return (
          <div key={item.href}>
            {item.dividerBefore ? (
              <div className="my-3 h-px bg-hairline" role="presentation" />
            ) : null}
            {item.external ? (
              <Link
                href={item.href}
                target="_blank"
                rel="noreferrer"
                onClick={onNavigate}
                className={linkClassName}
              >
                <Icon
                  className="h-5 w-5 shrink-0 text-muted transition-colors group-hover:text-black"
                  aria-hidden="true"
                />
                <span className="flex-1">{item.label}</span>
                <ExternalLink className="h-3.5 w-3.5 text-muted" aria-hidden="true" />
              </Link>
            ) : (
              <Link
                href={item.href}
                onClick={onNavigate}
                aria-current={active ? "page" : undefined}
                className={linkClassName}
              >
                <Icon
                  className={cn(
                    "h-5 w-5 shrink-0 transition-colors",
                    active ? "text-accent" : "text-muted group-hover:text-black",
                  )}
                  aria-hidden="true"
                />
                <span className="flex-1">{item.label}</span>
                {active ? (
                  <span className="h-1.5 w-1.5 rounded-full bg-accent" aria-hidden="true" />
                ) : null}
              </Link>
            )}
          </div>
        );
      })}
    </nav>
  );
}

function Brand() {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent text-white shadow-glow">
        <Smartphone className="h-5 w-5" aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <p className="truncate font-display text-sm font-semibold text-black">{STORE_NAME}</p>
        <p className="text-[10px] uppercase tracking-[0.18em] text-muted">Admin panel</p>
      </div>
    </div>
  );
}

export function AdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileOpen) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setMobileOpen(false);
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [mobileOpen]);

  return (
    <div className="min-h-screen bg-navy-900">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-hairline bg-navy-800 lg:flex">
        <div className="flex h-16 shrink-0 items-center border-b border-hairline px-4">
          <Brand />
        </div>
        <NavLinks pathname={pathname} />
        <div className="shrink-0 border-t border-hairline p-3">
          <LogoutButton className="w-full justify-start" />
        </div>
      </aside>

      <div className="flex min-h-screen flex-col lg:pl-64">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-hairline bg-navy-900/95 px-3 backdrop-blur lg:hidden">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation menu"
            aria-expanded={mobileOpen}
            aria-controls="admin-mobile-nav"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-hairline text-black transition hover:border-accent/40 hover:text-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>
          <div className="flex min-w-0 items-center gap-2">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-accent text-white">
              <Smartphone className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="truncate text-sm font-semibold text-black">{STORE_NAME}</span>
          </div>
          <span className="ml-auto shrink-0 rounded-full border border-hairline px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.14em] text-muted">
            Admin
          </span>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>

      {mobileOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Close navigation menu"
            onClick={() => setMobileOpen(false)}
            className="absolute inset-0 animate-fade-in cursor-default bg-black/60 backdrop-blur-sm"
          />
          <aside
            id="admin-mobile-nav"
            role="dialog"
            aria-modal="true"
            aria-label="Admin navigation"
            className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] animate-slide-in flex-col border-r border-hairline bg-navy-800 shadow-card"
          >
            <div className="flex h-16 shrink-0 items-center justify-between gap-3 border-b border-hairline px-4">
              <Brand />
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation menu"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-muted transition hover:bg-black/5 hover:text-black focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <NavLinks pathname={pathname} onNavigate={() => setMobileOpen(false)} />
            <div className="shrink-0 border-t border-hairline p-3">
              <LogoutButton className="w-full justify-start" />
            </div>
          </aside>
        </div>
      ) : null}
    </div>
  );
}
