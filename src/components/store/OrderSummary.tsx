import Image from "next/image";
import type { CartItem } from "@/types";
import { optimizedImageUrl } from "@/lib/image";
import { cn, formatPKR } from "@/lib/utils";

export interface OrderSummaryProps {
  items: CartItem[];
  subtotal?: number;
  deliveryCharge?: number;
  compact?: boolean;
  className?: string;
}

export default function OrderSummary({
  items,
  subtotal,
  deliveryCharge,
  compact = false,
  className,
}: OrderSummaryProps) {
  const computedSubtotal =
    subtotal ?? items.reduce((total, item) => total + item.price * item.quantity, 0);
  const itemCount = items.reduce((total, item) => total + item.quantity, 0);

  return (
    <section
      className={cn("card p-4 sm:p-5", compact && "p-3 sm:p-4", className)}
      aria-label="Order summary"
    >
      <div className="flex items-baseline justify-between gap-3">
        <h2
          className={cn(
            "font-display font-extrabold uppercase tracking-tight text-black",
            compact ? "text-base" : "text-lg",
          )}
        >
          Order Summary
        </h2>
        <span className="text-xs font-medium text-muted">
          {itemCount} {itemCount === 1 ? "item" : "items"}
        </span>
      </div>

      {items.length === 0 ? (
        <p className="mt-4 rounded-lg border border-dashed border-hairline px-3 py-6 text-center text-sm text-muted">
          Your cart is empty.
        </p>
      ) : (
        <ul className={cn("mt-4", compact ? "space-y-3" : "space-y-4")}>
          {items.map((item) => {
            const imageSize = compact ? 48 : 64;

            const variantLabel = [item.color, item.size].filter(Boolean).join(" / ");
            return (
              <li key={`${item.productId}::${item.variantId ?? ""}`} className="flex items-start gap-3">
                <div
                  className="relative shrink-0 overflow-hidden rounded-lg border border-hairline bg-navy-700/60"
                  style={{ width: imageSize, height: imageSize }}
                >
                  <Image
                    src={optimizedImageUrl(item.imageUrl, { width: imageSize * 2 })}
                    alt={item.name}
                    fill
                    sizes={`${imageSize}px`}
                    className="object-cover"
                  />
                </div>

                <div className="min-w-0 flex-1">
                  <p
                    className={cn(
                      "line-clamp-2 font-medium leading-snug text-black",
                      compact ? "text-xs" : "text-sm",
                    )}
                  >
                    {item.name}
                  </p>
                  <p className="mt-0.5 text-xs text-muted">
                    {formatPKR(item.price)} × {item.quantity}
                  </p>
                  {variantLabel ? <p className="mt-0.5 text-[11px] text-muted">{variantLabel}</p> : null}
                </div>

                <p
                  className={cn(
                    "shrink-0 font-semibold text-black",
                    compact ? "text-xs" : "text-sm",
                  )}
                >
                  {formatPKR(item.price * item.quantity)}
                </p>
              </li>
            );
          })}
        </ul>
      )}

      <div className="mt-4 space-y-2 border-t border-hairline pt-4">
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted">Subtotal</span>
          <span className="font-display text-lg font-extrabold text-black">
            {formatPKR(computedSubtotal)}
          </span>
        </div>
        {deliveryCharge && deliveryCharge > 0 ? (
          <>
            <div className="flex items-center justify-between text-xs text-muted">
              <span>Delivery</span>
              <span className="font-semibold text-black">{formatPKR(deliveryCharge)}</span>
            </div>
            <div className="flex items-center justify-between border-t border-hairline pt-2 text-sm font-semibold text-black">
              <span>Total</span>
              <span className="font-display text-lg font-extrabold text-black">
                {formatPKR(computedSubtotal + deliveryCharge)}
              </span>
            </div>
          </>
        ) : null}
      </div>
    </section>
  );
}
