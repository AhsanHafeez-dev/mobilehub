import type { Metadata } from "next";
import Link from "next/link";
import { AlertTriangle, ArrowRight, ShoppingBag } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { formatDate, formatPKR } from "@/lib/utils";
import type { OrderStatus } from "@/types";
import { StatsCards, type DashboardStats } from "@/components/admin/StatsCards";
import { StatusBadge } from "@/components/admin/StatusBadge";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Dashboard",
};

type RecentOrder = {
  id: string;
  orderNumber: string;
  customerName: string;
  totalAmount: number;
  status: OrderStatus;
  createdAt: Date;
};

type DashboardData = {
  stats: DashboardStats;
  recentOrders: RecentOrder[];
};

const EMPTY_STATS: DashboardStats = {
  totalOrders: 0,
  pendingOrders: 0,
  revenue: 0,
  activeProducts: 0,
};

export default async function AdminDashboardPage() {
  let data: DashboardData = { stats: EMPTY_STATS, recentOrders: [] };
  let loadError: string | null = null;

  try {
    const [totalOrders, pendingOrders, revenueAggregate, activeProducts, recentOrders] =
      await Promise.all([
        prisma.order.count(),
        prisma.order.count({ where: { status: "PENDING" } }),
        prisma.order.aggregate({
          _sum: { totalAmount: true },
          where: { status: { not: "CANCELLED" } },
        }),
        prisma.product.count({ where: { inStock: true } }),
        prisma.order.findMany({
          take: 6,
          orderBy: { createdAt: "desc" },
          select: {
            id: true,
            orderNumber: true,
            customerName: true,
            totalAmount: true,
            status: true,
            createdAt: true,
          },
        }),
      ]);

    data = {
      stats: {
        totalOrders,
        pendingOrders,
        revenue: revenueAggregate._sum.totalAmount ?? 0,
        activeProducts,
      },
      recentOrders: recentOrders.map((order) => ({
        ...order,
        status: order.status as OrderStatus,
      })),
    };
  } catch (error) {
    console.error("Failed to load dashboard data", error);
    loadError =
      "Live dashboard data could not be loaded. Check the database connection and refresh the page.";
  }

  const { stats, recentOrders } = data;

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-white sm:text-3xl">
            Dashboard
          </h1>
          <p className="mt-1 text-sm text-muted">Live snapshot of your store performance.</p>
        </div>
        <Link
          href="/admin/orders"
          className="inline-flex h-11 items-center gap-2 self-start rounded-xl border border-hairline px-3 text-sm font-medium text-muted transition hover:border-accent/40 hover:text-white sm:self-auto"
        >
          Manage orders
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </header>

      {loadError ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-amber-400/30 bg-amber-400/10 px-3.5 py-3 text-xs text-amber-200"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="leading-relaxed">{loadError}</span>
        </div>
      ) : null}

      <StatsCards stats={stats} />

      <section className="overflow-hidden rounded-2xl border border-hairline bg-navy-800">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline px-4 py-4 sm:px-6">
          <div>
            <h2 className="font-display text-base font-semibold text-white">Recent orders</h2>
            <p className="mt-0.5 text-xs text-muted">The six most recent orders placed.</p>
          </div>
          <Link
            href="/admin/orders"
            className="inline-flex h-11 items-center gap-1.5 rounded-xl px-3 text-sm font-medium text-accent transition hover:bg-accent/10 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
          >
            View all
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        {recentOrders.length === 0 ? (
          <div className="flex flex-col items-center gap-3 px-6 py-14 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-xl border border-accent/20 bg-accent/10 text-accent">
              <ShoppingBag className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-sm font-medium text-white">No orders yet</p>
              <p className="mt-1 text-xs text-muted">
                New orders will appear here as soon as customers check out.
              </p>
            </div>
          </div>
        ) : (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-hairline bg-navy-900/40 text-[11px] uppercase tracking-[0.12em] text-muted">
                  <tr>
                    <th scope="col" className="px-4 py-3 font-medium sm:px-6">
                      Order
                    </th>
                    <th scope="col" className="px-4 py-3 font-medium">
                      Customer
                    </th>
                    <th scope="col" className="px-4 py-3 font-medium">
                      Total
                    </th>
                    <th scope="col" className="px-4 py-3 font-medium">
                      Status
                    </th>
                    <th scope="col" className="px-4 py-3 font-medium sm:px-6">
                      Date
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline">
                  {recentOrders.map((order) => (
                    <tr key={order.id} className="transition-colors hover:bg-white/[0.02]">
                      <td className="px-4 py-3 sm:px-6">
                        <Link
                          href="/admin/orders"
                          className="font-mono text-xs font-medium text-white transition hover:text-accent"
                        >
                          {order.orderNumber}
                        </Link>
                      </td>
                      <td className="px-4 py-3 text-sm text-white">{order.customerName}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-sm font-semibold text-white">
                        {formatPKR(order.totalAmount)}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={order.status} />
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-xs text-muted sm:px-6">
                        {formatDate(order.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <ul className="divide-y divide-hairline md:hidden">
              {recentOrders.map((order) => (
                <li key={order.id} className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <Link
                        href="/admin/orders"
                        className="font-mono text-xs font-medium text-accent transition hover:text-white"
                      >
                        {order.orderNumber}
                      </Link>
                      <p className="mt-1 truncate text-sm text-white">{order.customerName}</p>
                      <p className="mt-1 text-[11px] text-muted">{formatDate(order.createdAt)}</p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-sm font-semibold text-white">
                        {formatPKR(order.totalAmount)}
                      </p>
                      <div className="mt-1.5">
                        <StatusBadge status={order.status} />
                      </div>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
    </div>
  );
}
