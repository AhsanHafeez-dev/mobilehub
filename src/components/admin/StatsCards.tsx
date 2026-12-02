import { Banknote, Clock3, Package, ShoppingBag } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { formatPKR } from "@/lib/utils";

export type DashboardStats = {
  totalOrders: number;
  pendingOrders: number;
  revenue: number;
  activeProducts: number;
};

type StatCard = {
  label: string;
  value: string;
  hint: string;
  icon: LucideIcon;
};

export function StatsCards({ stats }: { stats: DashboardStats }) {
  const cards: StatCard[] = [
    {
      label: "Total orders",
      value: stats.totalOrders.toLocaleString("en-PK"),
      hint: "All time",
      icon: ShoppingBag,
    },
    {
      label: "Pending orders",
      value: stats.pendingOrders.toLocaleString("en-PK"),
      hint: "Awaiting confirmation",
      icon: Clock3,
    },
    {
      label: "Revenue",
      value: formatPKR(stats.revenue),
      hint: "Excludes cancelled orders",
      icon: Banknote,
    },
    {
      label: "Active products",
      value: stats.activeProducts.toLocaleString("en-PK"),
      hint: "Available in the store",
      icon: Package,
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map((card) => {
        const Icon = card.icon;

        return (
          <article
            key={card.label}
            className="group relative overflow-hidden rounded-2xl border border-hairline bg-navy-800 p-5 transition-colors hover:border-accent/40"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full bg-accent/5 blur-2xl"
            />
            <div className="relative flex items-start justify-between gap-3">
              <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted">
                {card.label}
              </p>
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-accent/20 bg-accent/10 text-accent">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
            </div>
            <p className="relative mt-4 break-words font-display text-2xl font-semibold tracking-tight text-white">
              {card.value}
            </p>
            <p className="relative mt-1 text-xs text-muted">{card.hint}</p>
          </article>
        );
      })}
    </div>
  );
}
