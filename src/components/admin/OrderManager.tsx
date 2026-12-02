"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  Download,
  ImageIcon,
  Loader2,
  RefreshCw,
  Search,
  ShoppingCart,
  X,
} from "lucide-react";
import {
  ORDER_STATUSES,
  PAYMENT_LABELS,
  type OrderItem,
  type OrderRecord,
  type OrderStatus,
  type PaymentMethod,
} from "@/types";
import { cn, formatDate, formatPKR } from "@/lib/utils";
import { ORDER_STATUS_LABELS } from "@/components/admin/StatusBadge";

type Notice = {
  type: "success" | "error";
  message: string;
};

type ApiRecord = Record<string, unknown>;

const STATUS_BORDER: Record<OrderStatus, string> = {
  PENDING: "border-amber-400/40",
  CONFIRMED: "border-sky-400/40",
  SHIPPED: "border-violet-400/40",
  DELIVERED: "border-emerald-400/40",
  CANCELLED: "border-rose-400/40",
};

async function readJson(response: Response): Promise<ApiRecord> {
  try {
    const data: unknown = await response.json();
    return typeof data === "object" && data !== null ? (data as ApiRecord) : {};
  } catch {
    return {};
  }
}

function errorMessage(data: ApiRecord, fallback: string): string {
  if (typeof data.error === "string" && data.error.trim()) return data.error;
  if (typeof data.message === "string" && data.message.trim()) return data.message;
  return fallback;
}

function asCount(value: unknown): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : 0;
}

function itemsSummary(items: OrderItem[]): string {
  if (items.length === 0) return "No items";
  const totalQuantity = items.reduce((total, item) => total + item.quantity, 0);
  const names = items
    .slice(0, 2)
    .map((item) => item.name)
    .join(", ");
  const extra = items.length > 2 ? ` +${items.length - 2} more` : "";
  return `${names}${extra} · ${totalQuantity} ${totalQuantity === 1 ? "item" : "items"}`;
}

function fullItems(items: OrderItem[]): string {
  return items.map((item) => `${item.name} x ${item.quantity}`).join("\n");
}

function paymentLabel(method: PaymentMethod): string {
  return PAYMENT_LABELS[method];
}

export function OrderManager({ initialOrders }: { initialOrders: OrderRecord[] }) {
  const router = useRouter();
  const [orders, setOrders] = useState<OrderRecord[]>(initialOrders);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<OrderStatus | "ALL">("ALL");
  const [pendingIds, setPendingIds] = useState<string[]>([]);
  const [isSyncing, setIsSyncing] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);

  useEffect(() => {
    if (!notice) return;
    const timeout = window.setTimeout(() => setNotice(null), 5000);
    return () => window.clearTimeout(timeout);
  }, [notice]);

  const filteredOrders = useMemo(() => {
    const query = search.trim().toLowerCase();

    return orders.filter((order) => {
      if (statusFilter !== "ALL" && order.status !== statusFilter) return false;
      if (!query) return true;
      return (
        order.orderNumber.toLowerCase().includes(query) ||
        order.customerName.toLowerCase().includes(query) ||
        order.phone.toLowerCase().includes(query) ||
        order.city.toLowerCase().includes(query)
      );
    });
  }, [orders, search, statusFilter]);

  function clearFilters() {
    setSearch("");
    setStatusFilter("ALL");
  }

  async function updateStatus(orderId: string, status: OrderStatus) {
    if (pendingIds.includes(orderId)) return;

    const current = orders.find((order) => order.id === orderId);
    if (!current || current.status === status) return;

    const previousStatus = current.status;
    setPendingIds((ids) => [...ids, orderId]);
    setNotice(null);
    setOrders((items) =>
      items.map((order) => (order.id === orderId ? { ...order, status } : order)),
    );

    try {
      const response = await fetch(`/api/admin/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const data = await readJson(response);

      if (!response.ok) {
        throw new Error(errorMessage(data, "Could not update the order status."));
      }

      const updated = data.order;
      if (updated && typeof updated === "object") {
        const nextStatus = (updated as ApiRecord).status;
        if (
          typeof nextStatus === "string" &&
          (ORDER_STATUSES as readonly string[]).includes(nextStatus)
        ) {
          setOrders((items) =>
            items.map((order) =>
              order.id === orderId
                ? { ...order, status: nextStatus as OrderStatus }
                : order,
            ),
          );
        }
      }

      setNotice({
        type: "success",
        message: `${current.orderNumber} marked as ${ORDER_STATUS_LABELS[status].toLowerCase()}.`,
      });
      router.refresh();
    } catch (cause) {
      setOrders((items) =>
        items.map((order) =>
          order.id === orderId ? { ...order, status: previousStatus } : order,
        ),
      );
      setNotice({
        type: "error",
        message:
          cause instanceof Error ? cause.message : "Could not update the order status.",
      });
    } finally {
      setPendingIds((ids) => ids.filter((id) => id !== orderId));
    }
  }

  async function syncOrders() {
    if (isSyncing) return;

    setIsSyncing(true);
    setNotice(null);

    try {
      const response = await fetch("/api/admin/orders/sync", { method: "POST" });
      const data = await readJson(response);

      if (!response.ok) {
        throw new Error(errorMessage(data, "Google Sheets sync failed."));
      }

      const attempted = asCount(data.attempted);
      const synced = asCount(data.synced);
      const failed = asCount(data.failed);

      if (failed > 0) {
        setNotice({
          type: "error",
          message: `Synced ${synced} of ${attempted} orders. ${failed} failed — check the sheet configuration.`,
        });
      } else if (attempted === 0) {
        setNotice({ type: "success", message: "All orders are already synced." });
      } else {
        setNotice({
          type: "success",
          message: `Synced ${synced} of ${attempted} orders to Google Sheets.`,
        });
        setOrders((items) => items.map((order) => ({ ...order, syncedToSheet: true })));
      }

      router.refresh();
    } catch (cause) {
      setNotice({
        type: "error",
        message: cause instanceof Error ? cause.message : "Google Sheets sync failed.",
      });
    } finally {
      setIsSyncing(false);
    }
  }

  function statusSelect(order: OrderRecord) {
    const pending = pendingIds.includes(order.id);

    return (
      <div className="relative inline-flex items-center">
        <select
          value={order.status}
          onChange={(event) => void updateStatus(order.id, event.target.value as OrderStatus)}
          disabled={pending}
          aria-label={`Update status for order ${order.orderNumber}`}
          className={cn(
            "h-11 min-w-[9.5rem] appearance-none rounded-xl border bg-navy-900 pl-3 pr-9 text-xs font-medium text-white outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/20 disabled:cursor-wait disabled:opacity-60 [&>option]:bg-navy-800",
            STATUS_BORDER[order.status],
          )}
        >
          {ORDER_STATUSES.map((status) => (
            <option key={status} value={status}>
              {ORDER_STATUS_LABELS[status]}
            </option>
          ))}
        </select>
        {pending ? (
          <Loader2
            className="pointer-events-none absolute right-2.5 h-3.5 w-3.5 animate-spin text-accent"
            aria-hidden="true"
          />
        ) : (
          <ChevronDown
            className="pointer-events-none absolute right-2.5 h-3.5 w-3.5 text-muted"
            aria-hidden="true"
          />
        )}
      </div>
    );
  }

  return (
    <>
      <div className="overflow-hidden rounded-2xl border border-hairline bg-navy-800">
        <div className="flex flex-col gap-3 border-b border-hairline px-4 py-4 xl:flex-row xl:items-center xl:justify-between sm:px-6">
        <div className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative min-w-0 flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search order #, customer or phone"
              aria-label="Search orders"
              className="h-11 w-full rounded-xl border border-hairline bg-navy-900 pl-10 pr-3 text-sm text-white placeholder:text-muted/50 outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/20"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(event) =>
              setStatusFilter(event.target.value as OrderStatus | "ALL")
            }
            aria-label="Filter orders by status"
            className="h-11 w-full rounded-xl border border-hairline bg-navy-900 px-3 text-sm text-white outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/20 sm:w-48 [&>option]:bg-navy-800"
          >
            <option value="ALL">All statuses</option>
            {ORDER_STATUSES.map((status) => (
              <option key={status} value={status}>
                {ORDER_STATUS_LABELS[status]}
              </option>
            ))}
          </select>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => void syncOrders()}
            disabled={isSyncing}
            className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-accent px-4 text-sm font-semibold text-white transition hover:bg-accent-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/50 disabled:cursor-not-allowed disabled:opacity-60 sm:flex-none"
          >
            {isSyncing ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
            )}
            {isSyncing ? "Syncing…" : "Sync Sheet"}
          </button>
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a
            href="/api/admin/orders/export"
            download
            className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl border border-hairline bg-navy-900 px-4 text-sm font-medium text-muted transition hover:border-accent/40 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 sm:flex-none"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Export CSV
          </a>
        </div>
      </div>

      <div className="border-b border-hairline px-4 py-2.5 text-xs text-muted sm:px-6">
        Showing {filteredOrders.length.toLocaleString("en-PK")} of{" "}
        {orders.length.toLocaleString("en-PK")} orders
        {search || statusFilter !== "ALL" ? (
          <button
            type="button"
            onClick={clearFilters}
            className="ml-3 inline-flex items-center gap-1 rounded-md py-1 text-accent transition hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
          >
            <X className="h-3 w-3" aria-hidden="true" />
            Clear filters
          </button>
        ) : null}
      </div>

      {filteredOrders.length === 0 ? (
        <div className="flex flex-col items-center gap-3 px-6 py-16 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-xl border border-accent/20 bg-accent/10 text-accent">
            <ShoppingCart className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <p className="text-sm font-medium text-white">
              {orders.length === 0 ? "No orders yet" : "No orders match your filters"}
            </p>
            <p className="mt-1 text-xs text-muted">
              {orders.length === 0
                ? "Orders will appear here as soon as customers check out."
                : "Try a different search term or status."}
            </p>
          </div>
          {orders.length > 0 ? (
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex h-11 items-center gap-2 rounded-xl border border-hairline px-4 text-sm font-medium text-muted transition hover:border-accent/40 hover:text-white"
            >
              Clear filters
            </button>
          ) : null}
        </div>
      ) : (
        <>
          <div className="hidden overflow-x-auto lg:block">
            <table className="w-full min-w-[980px] text-left text-sm">
              <thead className="border-b border-hairline bg-navy-900/40 text-[11px] uppercase tracking-[0.12em] text-muted">
                <tr>
                  <th scope="col" className="px-4 py-3 font-medium sm:px-6">
                    Date
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Order
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Customer
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Items
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Total
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Payment
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Proof
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium sm:px-6">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {filteredOrders.map((order) => (
                  <tr key={order.id} className="align-top transition-colors hover:bg-white/[0.02]">
                    <td className="whitespace-nowrap px-4 py-3 text-xs text-muted sm:px-6">
                      {formatDate(order.createdAt)}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-mono text-xs font-medium text-white">
                        {order.orderNumber}
                      </p>
                      {order.syncedToSheet ? (
                        <span className="mt-1.5 inline-flex items-center gap-1 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-2 py-0.5 text-[10px] font-medium text-emerald-300">
                          <CheckCircle2 className="h-2.5 w-2.5" aria-hidden="true" />
                          Sheet
                        </span>
                      ) : null}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-white">{order.customerName}</p>
                      <p className="mt-0.5 text-xs text-muted">{order.phone}</p>
                      <p className="text-xs text-muted">{order.city}</p>
                    </td>
                    <td
                      className="max-w-[220px] px-4 py-3 text-xs leading-relaxed text-muted"
                      title={fullItems(order.items)}
                    >
                      {itemsSummary(order.items)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-sm font-semibold text-white">
                      {formatPKR(order.totalAmount)}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <p className="text-white">
                        {paymentLabel(order.paymentMethod)}
                      </p>
                      {order.transactionId ? (
                        <p
                          className="mt-0.5 max-w-[140px] truncate text-muted"
                          title={order.transactionId}
                        >
                          TID: {order.transactionId}
                        </p>
                      ) : null}
                    </td>
                    <td className="px-4 py-3">
                      {order.paymentProofUrl ? (
                        <a
                          href={order.paymentProofUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-hairline px-2.5 text-xs font-medium text-muted transition hover:border-accent/40 hover:text-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
                        >
                          <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
                          View
                        </a>
                      ) : (
                        <span className="text-xs text-muted/50">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3 sm:px-6">{statusSelect(order)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ul className="divide-y divide-hairline lg:hidden">
            {filteredOrders.map((order) => (
              <li key={order.id} className="space-y-3 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-mono text-xs font-medium text-accent">
                      {order.orderNumber}
                    </p>
                    <p className="mt-1 truncate text-sm font-medium text-white">
                      {order.customerName}
                    </p>
                    <p className="mt-0.5 text-xs text-muted">
                      {order.phone} · {order.city}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-sm font-semibold text-white">
                      {formatPKR(order.totalAmount)}
                    </p>
                    <p className="mt-0.5 text-[11px] text-muted">
                      {paymentLabel(order.paymentMethod)}
                    </p>
                  </div>
                </div>

                <p className="text-xs leading-relaxed text-muted">
                  {itemsSummary(order.items)}
                </p>

                <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-[11px] text-muted">
                  <span>{formatDate(order.createdAt)}</span>
                  {order.transactionId ? (
                    <span className="truncate">TID: {order.transactionId}</span>
                  ) : null}
                  {order.paymentProofUrl ? (
                    <a
                      href={order.paymentProofUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 font-medium text-accent transition hover:text-white"
                    >
                      <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
                      View proof
                    </a>
                  ) : null}
                  {order.syncedToSheet ? (
                    <span className="inline-flex items-center gap-1 text-emerald-300">
                      <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                      Synced
                    </span>
                  ) : null}
                </div>

                <div className="flex items-center justify-between gap-3">
                  <span className="text-[11px] uppercase tracking-[0.12em] text-muted">
                    Status
                  </span>
                  {statusSelect(order)}
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
      </div>

      {notice ? (
        <div
          role={notice.type === "error" ? "alert" : "status"}
          className={cn(
            "fixed bottom-4 left-4 right-4 z-[60] flex animate-modal-in items-start gap-2 rounded-xl border px-3.5 py-3 text-xs shadow-card backdrop-blur sm:left-auto sm:max-w-sm",
            notice.type === "error"
              ? "border-rose-400/40 bg-rose-950/90 text-rose-100"
              : "border-emerald-400/40 bg-emerald-950/90 text-emerald-100",
          )}
        >
          {notice.type === "error" ? (
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          ) : (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          )}
          <span className="flex-1 leading-relaxed">{notice.message}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            aria-label="Dismiss message"
            className="-mr-1 flex h-5 w-5 shrink-0 items-center justify-center rounded opacity-70 transition hover:bg-white/10 hover:opacity-100"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      ) : null}
    </>
  );
}
