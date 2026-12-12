"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import { useUIStore } from "@/store/ui";
import { cartLineId, useHydratedCart } from "@/store/cart";
import { formatPKR } from "@/lib/utils";
import ProductImage from "./ProductImage";
import EmptyState from "./EmptyState";

const MAX_QUANTITY = 99;

export default function CartDrawer() {
  const router = useRouter();
  const isCartOpen = useUIStore((state) => state.isCartOpen);
  const closeCart = useUIStore((state) => state.closeCart);
  const { hydrated, items, itemCount, subtotal, updateQuantity, removeItem } =
    useHydratedCart();
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!isCartOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") closeCart();
    }

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isCartOpen, closeCart]);

  if (!isCartOpen) return null;

  function goToCheckout() {
    closeCart();
    router.push("/checkout");
  }

  return (
    <div className="fixed inset-0 z-[70]">
      <div
        className="absolute inset-0 bg-black/40 backdrop-blur-sm"
        onClick={closeCart}
        aria-hidden="true"
      />

      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="cart-drawer-title"
        className="absolute inset-y-0 right-0 flex h-full w-full max-w-md flex-col border-l border-hairline bg-white shadow-2xl"
      >
        <header className="flex items-center justify-between gap-3 border-b border-hairline px-4 py-4 sm:px-5">
          <div>
            <h2
              id="cart-drawer-title"
              className="font-display text-lg font-extrabold uppercase tracking-tight text-black"
            >
              Your Cart
            </h2>
            <p className="text-xs text-muted">
              {itemCount} {itemCount === 1 ? "item" : "items"}
            </p>
          </div>

          <button
            ref={closeButtonRef}
            type="button"
            onClick={closeCart}
            className="grid h-11 w-11 place-items-center rounded-lg border border-hairline bg-white text-black transition-colors hover:border-accent/60 hover:text-accent"
            aria-label="Close cart"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto px-4 py-4 sm:px-5">
          {!hydrated ? (
            <div className="space-y-3" aria-hidden="true">
              {[0, 1, 2].map((row) => (
                <div
                  key={row}
                  className="h-24 animate-pulse rounded-xl border border-hairline bg-navy-700/50"
                />
              ))}
              <p className="sr-only" role="status">
                Loading your cart…
              </p>
            </div>
          ) : items.length === 0 ? (
            <EmptyState
              className="mt-6 border-0 bg-transparent px-2"
              icon={<ShoppingBag className="h-6 w-6" />}
              title="Your cart is empty"
              description="Add a phone, charger or accessory and it will show up here."
              action={
                <button type="button" onClick={closeCart} className="btn-primary">
                  Continue shopping
                </button>
              }
            />
          ) : (
            <ul className="space-y-3">
              {items.map((item) => {
                const lineId = cartLineId(item.productId, item.variantId);
                const variantLabel = [item.color, item.size].filter(Boolean).join(" / ");
                return (
                <li
                  key={lineId}
                  className="flex gap-3 rounded-xl border border-hairline bg-white p-3"
                >
                  <Link
                    href={`/product/${item.slug}`}
                    onClick={closeCart}
                    className="shrink-0 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                    aria-label={`View ${item.name}`}
                  >
                    <ProductImage
                      src={item.imageUrl}
                      alt={item.name}
                      width={160}
                      sizes="80px"
                      containerClassName="h-20 w-20 rounded-lg border border-hairline"
                    />
                  </Link>

                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <div className="flex items-start justify-between gap-1">
                      <Link
                        href={`/product/${item.slug}`}
                        onClick={closeCart}
                        className="line-clamp-2 pr-1 text-sm font-semibold leading-snug text-black transition-colors hover:text-accent"
                      >
                        {item.name}
                      </Link>
                      <button
                        type="button"
                        onClick={() => removeItem(lineId)}
                        className="grid h-11 w-11 shrink-0 place-items-center rounded-lg text-muted transition-colors hover:bg-red-400/10 hover:text-red-300"
                        aria-label={`Remove ${item.name} from cart`}
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>

                    <p className="text-xs font-semibold text-accent">
                      {formatPKR(item.price)}
                    </p>
                    {variantLabel ? (
                      <p className="text-[11px] text-muted">{variantLabel}</p>
                    ) : null}

                    <div className="mt-auto flex items-center justify-between gap-2">
                      <div className="inline-flex items-center rounded-lg border border-hairline bg-navy-900">
                        <button
                          type="button"
                          onClick={() =>
                            updateQuantity(lineId, item.quantity - 1)
                          }
                          disabled={item.quantity <= 1}
                          className="grid h-11 w-11 place-items-center rounded-l-lg text-black transition-colors hover:bg-black/5 disabled:cursor-not-allowed disabled:opacity-40"
                          aria-label={`Decrease quantity of ${item.name}`}
                        >
                          <Minus className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <span className="grid h-11 min-w-[2.5rem] place-items-center border-x border-hairline text-sm font-semibold text-black">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            updateQuantity(lineId, item.quantity + 1)
                          }
                          disabled={item.quantity >= MAX_QUANTITY}
                          className="grid h-11 w-11 place-items-center rounded-r-lg text-black transition-colors hover:bg-black/5 disabled:cursor-not-allowed disabled:opacity-40"
                          aria-label={`Increase quantity of ${item.name}`}
                        >
                          <Plus className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>

                      <span className="text-sm font-semibold text-black">
                        {formatPKR(item.price * item.quantity)}
                      </span>
                    </div>
                  </div>
                </li>
              );})}
            </ul>
          )}
        </div>

        {hydrated && items.length > 0 ? (
          <footer className="border-t border-hairline bg-black/[0.03] px-4 py-4 sm:px-5">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted">Subtotal</span>
              <span className="font-display text-xl font-extrabold text-black">
                {formatPKR(subtotal)}
              </span>
            </div>
            <p className="mt-1 text-xs text-muted">
              Shipping is calculated at delivery. No online payment required.
            </p>

            <button
              type="button"
              onClick={goToCheckout}
              className="btn-primary mt-3 w-full text-base"
            >
              Checkout
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={closeCart}
              className="btn-ghost mt-1 w-full"
            >
              Continue shopping
            </button>
          </footer>
        ) : null}
      </aside>
    </div>
  );
}
