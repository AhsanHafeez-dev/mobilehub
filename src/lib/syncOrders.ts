import { appendOrderToSheet, isGoogleSheetsConfigured } from "@/lib/googleSheets";
import { parseOrderItems } from "@/lib/orders";
import { prisma } from "@/lib/prisma";

/**
 * The minimum shape needed to push an order to Google Sheets and mark it as
 * synced. Kept structural so it accepts Prisma `Order` records directly.
 */
export type SheetSyncOrder = {
  id: string;
  orderNumber: string;
  createdAt: Date | string;
  customerName: string;
  phone: string;
  city: string;
  address: string;
  items: unknown;
  totalAmount: number;
  paymentMethod: string;
  transactionId: string | null;
  status: string;
};

const SYNC_BATCH_SIZE = 200;

/**
 * Appends a single order to the configured Google Sheet and flips
 * `syncedToSheet` to true only when the append succeeds.
 *
 * Never throws: Sheets outages must not break checkout or admin updates.
 * Returns true on success, false on failure (and logs the reason).
 */
export async function syncOrderToSheet(order: SheetSyncOrder): Promise<boolean> {
  if (!isGoogleSheetsConfigured()) {
    console.warn(
      `Google Sheets is not configured; order ${order.orderNumber} stays unsynced and can be retried from the admin panel.`,
    );
    return false;
  }

  try {
    await appendOrderToSheet({
      orderNumber: order.orderNumber,
      createdAt: order.createdAt,
      customerName: order.customerName,
      phone: order.phone,
      city: order.city,
      address: order.address,
      items: parseOrderItems(order.items),
      totalAmount: order.totalAmount,
      paymentMethod: order.paymentMethod,
      transactionId: order.transactionId,
      status: order.status,
    });

    await prisma.order.update({
      where: { id: order.id },
      data: { syncedToSheet: true },
    });

    return true;
  } catch (error) {
    console.error(
      `Failed to sync order ${order.orderNumber} to Google Sheets`,
      error,
    );
    return false;
  }
}

/**
 * Syncs every order that was never written to the Google Sheet.
 * Processes sequentially to stay friendly to the Sheets API quota.
 */
export async function syncUnsyncedOrders(): Promise<{
  attempted: number;
  synced: number;
  failed: number;
}> {
  const orders = await prisma.order.findMany({
    where: { syncedToSheet: false },
    orderBy: { createdAt: "asc" },
    take: SYNC_BATCH_SIZE,
  });

  let synced = 0;

  for (const order of orders) {
    const didSync = await syncOrderToSheet(order);
    if (didSync) synced += 1;
  }

  return {
    attempted: orders.length,
    synced,
    failed: orders.length - synced,
  };
}
