import type { OrderStatus } from "@/types";
import { cn } from "@/lib/utils";

const BADGE_BASE =
  "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium leading-none";

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  PENDING: "Pending",
  CONFIRMED: "Confirmed",
  SHIPPED: "Shipped",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
};

const ORDER_STATUS_CLASSES: Record<OrderStatus, string> = {
  PENDING: "border-amber-400/30 bg-amber-400/10 text-amber-300",
  CONFIRMED: "border-sky-400/30 bg-sky-400/10 text-sky-300",
  SHIPPED: "border-violet-400/30 bg-violet-400/10 text-violet-300",
  DELIVERED: "border-emerald-400/30 bg-emerald-400/10 text-emerald-300",
  CANCELLED: "border-rose-400/30 bg-rose-400/10 text-rose-300",
};

type StatusBadgeProps = {
  status: OrderStatus;
  className?: string;
};

export function StatusBadge({ status, className }: StatusBadgeProps) {
  return (
    <span className={cn(BADGE_BASE, ORDER_STATUS_CLASSES[status], className)}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
      {ORDER_STATUS_LABELS[status]}
    </span>
  );
}

type StockBadgeProps = {
  inStock: boolean;
  className?: string;
};

export function StockBadge({ inStock, className }: StockBadgeProps) {
  return (
    <span
      className={cn(
        BADGE_BASE,
        inStock
          ? "border-emerald-400/30 bg-emerald-400/10 text-emerald-300"
          : "border-rose-400/30 bg-rose-400/10 text-rose-300",
        className,
      )}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
      {inStock ? "In stock" : "Out of stock"}
    </span>
  );
}
