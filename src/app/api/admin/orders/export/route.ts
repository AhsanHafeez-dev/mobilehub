import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { parseOrderItems } from "@/lib/orders";
import { prisma } from "@/lib/prisma";
import { formatDate } from "@/lib/utils";
import { PAYMENT_LABELS, type PaymentMethod } from "@/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const CSV_HEADERS = [
  "Order ID",
  "Date & Time",
  "Customer Name",
  "Phone Number",
  "City",
  "Full Address",
  "Ordered Items",
  "Total Amount (PKR)",
  "Payment Method",
  "Transaction ID",
  "Order Status",
  "Synced",
] as const;

/** RFC 4180 escaping: quote only when needed and double embedded quotes. */
function escapeCsvValue(value: string): string {
  if (/[",\r\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

function paymentLabel(method: string): string {
  return PAYMENT_LABELS[method as PaymentMethod] ?? method;
}

function todayInKarachi(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Karachi",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

export async function GET(_request: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  try {
    const orders = await prisma.order.findMany({
      orderBy: { createdAt: "desc" },
    });

    const rows: string[] = [CSV_HEADERS.join(",")];

    for (const order of orders) {
      const items = parseOrderItems(order.items)
        .map((item) => `${item.name} x ${item.quantity}`)
        .join("; ");

      const values = [
        order.orderNumber,
        formatDate(order.createdAt),
        order.customerName,
        order.phone,
        order.city,
        order.address,
        items,
        String(order.totalAmount),
        paymentLabel(order.paymentMethod),
        order.transactionId ?? "",
        order.status,
        order.syncedToSheet ? "Yes" : "No",
      ];

      rows.push(values.map(escapeCsvValue).join(","));
    }

    // UTF-8 BOM keeps Excel from mangling non-ASCII customer names.
    const csv = `\uFEFF${rows.join("\r\n")}\r\n`;
    const filename = `orders-${todayInKarachi()}.csv`;

    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("Failed to export orders", error);
    return NextResponse.json(
      { error: "Could not export orders right now." },
      { status: 500 },
    );
  }
}
