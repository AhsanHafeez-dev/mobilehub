import type { Metadata } from "next";
import { AlertTriangle } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { parseOrderItems } from "@/lib/orders";
import type { OrderRecord, OrderStatus, PaymentMethod } from "@/types";
import { OrderManager } from "@/components/admin/OrderManager";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Orders",
};

export default async function AdminOrdersPage() {
  let orders: OrderRecord[] = [];
  let loadError: string | null = null;

  try {
    const rows = await prisma.order.findMany({ orderBy: { createdAt: "desc" } });

    orders = rows.map((order) => ({
      id: order.id,
      orderNumber: order.orderNumber,
      customerName: order.customerName,
      phone: order.phone,
      city: order.city,
      address: order.address,
      notes: order.notes,
      items: parseOrderItems(order.items),
      totalAmount: order.totalAmount,
      paymentMethod: order.paymentMethod as PaymentMethod,
      transactionId: order.transactionId,
      paymentProofUrl: order.paymentProofUrl,
      status: order.status as OrderStatus,
      syncedToSheet: order.syncedToSheet,
      createdAt: order.createdAt.toISOString(),
      updatedAt: order.updatedAt.toISOString(),
    }));
  } catch (error) {
    console.error("Failed to load orders", error);
    loadError = "Orders could not be loaded. Check the database connection and refresh the page.";
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-white sm:text-3xl">
            Orders
          </h1>
          <p className="mt-1 text-sm text-muted">
            Review orders, update fulfilment status and sync with Google Sheets.
          </p>
        </div>
        <p className="text-xs text-muted sm:text-right">
          {orders.length.toLocaleString("en-PK")} {orders.length === 1 ? "order" : "orders"} total
        </p>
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

      <OrderManager initialOrders={orders} />
    </div>
  );
}
