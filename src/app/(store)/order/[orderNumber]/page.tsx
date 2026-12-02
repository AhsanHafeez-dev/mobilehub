import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  CheckCircle2,
  CreditCard,
  FileText,
  MapPin,
  MessageCircle,
  Package,
  Phone,
  User,
} from "lucide-react";
import {
  ORDER_STATUSES,
  PAYMENT_LABELS,
  PAYMENT_METHODS,
  type OrderStatus,
} from "@/types";
import { optimizedImageUrl } from "@/lib/image";
import { buildWhatsAppMessage, parseOrderItems, whatsappLink } from "@/lib/orders";
import { prisma } from "@/lib/prisma";
import { cn, formatDate, formatPKR, normalizePhone } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Order Confirmation",
  description: "Your order has been received.",
};

interface OrderPageProps {
  params: { orderNumber: string };
}

const STATUS_STYLES: Record<OrderStatus, string> = {
  PENDING: "border-amber-400/40 bg-amber-400/10 text-amber-300",
  CONFIRMED: "border-sky-400/40 bg-sky-400/10 text-sky-300",
  SHIPPED: "border-indigo-400/40 bg-indigo-400/10 text-indigo-300",
  DELIVERED: "border-emerald-400/40 bg-emerald-400/10 text-emerald-300",
  CANCELLED: "border-red-400/40 bg-red-400/10 text-red-300",
};

function statusLabel(status: OrderStatus): string {
  return status.charAt(0) + status.slice(1).toLowerCase();
}

export default async function OrderPage({ params }: OrderPageProps) {
  const order = await prisma.order.findUnique({
    where: { orderNumber: params.orderNumber },
  });

  if (!order) {
    notFound();
  }

  const items = parseOrderItems(order.items);
  const paymentMethod =
    PAYMENT_METHODS.find((method) => method === order.paymentMethod) ?? "COD";
  const status = ORDER_STATUSES.find((value) => value === order.status) ?? "PENDING";
  const firstName = order.customerName.trim().split(/\s+/)[0] || order.customerName;

  const whatsappHref = whatsappLink(
    buildWhatsAppMessage({
      orderNumber: order.orderNumber,
      customerName: order.customerName,
      phone: order.phone,
      city: order.city,
      address: order.address,
      items,
      totalAmount: order.totalAmount,
      paymentMethod,
      transactionId: order.transactionId,
    }),
  );

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <section className="card overflow-hidden">
        <div className="border-b border-hairline bg-gradient-to-r from-accent/15 via-navy-800 to-navy-800 p-5 sm:p-6">
          <p className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-300">
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            Order placed successfully
          </p>

          <h1 className="mt-2 font-display text-3xl font-black uppercase leading-tight tracking-tight text-white">
            Thank you, {firstName}!
          </h1>

          <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-muted">
            We have received your order and will confirm it on WhatsApp or by phone before
            dispatch.
          </p>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="badge border-white/20 bg-navy-950/60 text-white">
              Order {order.orderNumber}
            </span>
            <span className={cn("badge", STATUS_STYLES[status])}>
              {statusLabel(status)}
            </span>
            <span className="text-xs text-muted">{formatDate(order.createdAt)}</span>
          </div>
        </div>

        <div className="p-5 sm:p-6">
          <h2 className="font-display text-lg font-extrabold uppercase tracking-tight text-white">
            Order Summary
          </h2>

          <ul className="mt-4 space-y-3">
            {items.map((item, index) => (
              <li
                key={`${item.productId}-${index}`}
                className="flex items-center gap-3"
              >
                {item.imageUrl ? (
                  <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg border border-hairline bg-navy-700/60">
                    <Image
                      src={optimizedImageUrl(item.imageUrl, { width: 112 })}
                      alt={item.name}
                      fill
                      sizes="56px"
                      className="object-cover"
                    />
                  </div>
                ) : (
                  <span className="grid h-14 w-14 shrink-0 place-items-center rounded-lg border border-hairline bg-navy-700/60 text-muted">
                    <Package className="h-5 w-5" aria-hidden="true" />
                  </span>
                )}

                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-white">{item.name}</p>
                  <p className="text-xs text-muted">
                    {formatPKR(item.price)} × {item.quantity}
                  </p>
                </div>

                <p className="shrink-0 text-sm font-semibold text-white">
                  {formatPKR(item.price * item.quantity)}
                </p>
              </li>
            ))}
          </ul>

          <div className="mt-4 flex items-center justify-between border-t border-hairline pt-4">
            <span className="text-sm text-muted">Total</span>
            <span className="font-display text-2xl font-extrabold text-accent">
              {formatPKR(order.totalAmount)}
            </span>
          </div>
          <p className="mt-1 text-xs text-muted">Shipping is calculated at delivery.</p>
        </div>
      </section>

      <div className="grid gap-4 sm:grid-cols-2">
        <section className="card p-5" aria-labelledby="customer-details-title">
          <h2
            id="customer-details-title"
            className="inline-flex items-center gap-2 font-display text-base font-extrabold uppercase tracking-tight text-white"
          >
            <User className="h-4 w-4 text-accent" aria-hidden="true" />
            Customer Details
          </h2>

          <dl className="mt-3 space-y-2.5 text-sm">
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted">Name</dt>
              <dd className="mt-0.5 text-white">{order.customerName}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted">Phone</dt>
              <dd className="mt-0.5">
                <a
                  href={`tel:${normalizePhone(order.phone)}`}
                  className="inline-flex items-center gap-1.5 text-white transition-colors hover:text-accent"
                >
                  <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                  {order.phone}
                </a>
              </dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted">Delivery address</dt>
              <dd className="mt-0.5 flex items-start gap-1.5 text-white">
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent" aria-hidden="true" />
                <span>
                  {order.address}, {order.city}
                </span>
              </dd>
            </div>
            {order.notes ? (
              <div>
                <dt className="text-xs uppercase tracking-wide text-muted">Notes</dt>
                <dd className="mt-0.5 text-white">{order.notes}</dd>
              </div>
            ) : null}
          </dl>
        </section>

        <section className="card p-5" aria-labelledby="payment-details-title">
          <h2
            id="payment-details-title"
            className="inline-flex items-center gap-2 font-display text-base font-extrabold uppercase tracking-tight text-white"
          >
            <CreditCard className="h-4 w-4 text-accent" aria-hidden="true" />
            Payment Details
          </h2>

          <dl className="mt-3 space-y-2.5 text-sm">
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted">Method</dt>
              <dd className="mt-0.5 text-white">{PAYMENT_LABELS[paymentMethod]}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted">Status</dt>
              <dd className="mt-1">
                <span className={cn("badge", STATUS_STYLES[status])}>
                  {statusLabel(status)}
                </span>
              </dd>
            </div>
            {order.transactionId ? (
              <div>
                <dt className="text-xs uppercase tracking-wide text-muted">Transaction ID</dt>
                <dd className="mt-0.5 break-all text-white">{order.transactionId}</dd>
              </div>
            ) : null}
            {order.paymentProofUrl ? (
              <div>
                <dt className="text-xs uppercase tracking-wide text-muted">Payment proof</dt>
                <dd className="mt-0.5">
                  <a
                    href={order.paymentProofUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-accent transition-colors hover:text-white"
                  >
                    <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                    View uploaded proof
                  </a>
                </dd>
              </div>
            ) : null}
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted">Amount</dt>
              <dd className="mt-0.5 font-semibold text-white">
                {formatPKR(order.totalAmount)}
              </dd>
            </div>
          </dl>
        </section>
      </div>

      <section className="card p-5 sm:p-6" aria-labelledby="whatsapp-title">
        <h2
          id="whatsapp-title"
          className="font-display text-lg font-extrabold uppercase tracking-tight text-white"
        >
          Confirm faster on WhatsApp
        </h2>
        <p className="mt-1.5 text-sm leading-relaxed text-muted">
          Send your order details to our team so we can confirm stock and dispatch your
          parcel quickly.
        </p>

        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-primary w-full sm:w-auto"
          >
            <MessageCircle className="h-4 w-4" aria-hidden="true" />
            Send order on WhatsApp
          </a>
          <Link href="/" className="btn-secondary w-full sm:w-auto">
            Continue shopping
          </Link>
        </div>
      </section>
    </div>
  );
}
