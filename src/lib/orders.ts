import type { OrderItem, PaymentMethod } from "@/types";
import { formatPKR } from "@/lib/utils";
import { PAYMENT_LABELS } from "@/types";

export function generateOrderNumber(): string {
  const year = new Date().getFullYear();
  const random = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `ORD-${year}-${random}`;
}

export function parseOrderItems(value: unknown): OrderItem[] {
  if (!Array.isArray(value)) return [];

  return value.flatMap((item) => {
    if (typeof item !== "object" || item === null) return [];
    const record = item as Record<string, unknown>;
    return [
      {
        productId: String(record.productId ?? ""),
        name: String(record.name ?? "Product"),
        price: Number(record.price ?? 0),
        quantity: Number(record.quantity ?? 1),
        imageUrl: record.imageUrl ? String(record.imageUrl) : undefined,
        variantId: typeof record.variantId === "string" ? record.variantId : null,
        color: typeof record.color === "string" ? record.color : null,
        size: typeof record.size === "string" ? record.size : null,
      },
    ];
  });
}

export function buildWhatsAppMessage(order: {
  orderNumber: string;
  customerName: string;
  phone: string;
  city: string;
  address: string;
  items: OrderItem[];
  totalAmount: number;
  paymentMethod: PaymentMethod;
  transactionId?: string | null;
}): string {
  const items = order.items
    .map((item) => `• ${item.name} x ${item.quantity} = ${formatPKR(item.price * item.quantity)}`)
    .join("\n");

  const paymentLine = `Payment: ${PAYMENT_LABELS[order.paymentMethod]}${
    order.transactionId ? ` (TID: ${order.transactionId})` : ""
  }`;

  return [
    `*New Order ${order.orderNumber}*`,
    "",
    `Name: ${order.customerName}`,
    `Phone: ${order.phone}`,
    `City: ${order.city}`,
    `Address: ${order.address}`,
    "",
    "*Items*",
    items,
    "",
    `Total: ${formatPKR(order.totalAmount)}`,
    paymentLine,
  ].join("\n");
}

export function whatsappLink(message: string): string {
  const number = (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "923001234567").replace(/\D/g, "");
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}
