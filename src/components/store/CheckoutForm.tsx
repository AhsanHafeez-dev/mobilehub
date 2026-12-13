"use client";

import {
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type FormEvent,
  type ReactNode,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  Landmark,
  Loader2,
  Lock,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  UploadCloud,
  Wallet,
} from "lucide-react";
import { checkoutSchema, type CheckoutInput } from "@/lib/validation";
import { PAYMENT_LABELS, PAYMENT_METHODS, type PaymentMethod } from "@/types";
import { useHydratedCart } from "@/store/cart";
import { STORE_NAME } from "@/lib/constants";
import { cn, formatPKR } from "@/lib/utils";
import EmptyState from "./EmptyState";
import OrderSummary from "./OrderSummary";

const EASYPAISA_NUMBER = process.env.NEXT_PUBLIC_EASYPAISA_NUMBER || "0300 1234567";
const BANK_NAME = process.env.NEXT_PUBLIC_BANK_NAME || "Meezan Bank";
const BANK_ACCOUNT_TITLE = process.env.NEXT_PUBLIC_BANK_ACCOUNT_TITLE || STORE_NAME;
const BANK_IBAN = process.env.NEXT_PUBLIC_BANK_IBAN || "PK00 MEZN 0000 0000 0000 0000";

const PAYMENT_ICONS: Record<PaymentMethod, ReactNode> = {
  COD: <Wallet className="h-5 w-5" aria-hidden="true" />,
  EASYPAISA: <Smartphone className="h-5 w-5" aria-hidden="true" />,
  BANK_TRANSFER: <Landmark className="h-5 w-5" aria-hidden="true" />,
};

interface FormState {
  customerName: string;
  phone: string;
  city: string;
  address: string;
  notes: string;
  paymentMethod: PaymentMethod;
  transactionId: string;
}

type FieldErrors = Partial<Record<keyof CheckoutInput, string>>;

const INITIAL_FORM: FormState = {
  customerName: "",
  phone: "",
  city: "",
  address: "",
  notes: "",
  paymentMethod: "COD",
  transactionId: "",
};

export default function CheckoutForm() {
  const router = useRouter();
  const { hydrated, items, subtotal, clearCart } = useHydratedCart();

  const [form, setForm] = useState<FormState>(INITIAL_FORM);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [paymentProofUrl, setPaymentProofUrl] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [dragging, setDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  function updateField<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((previous) => ({ ...previous, [key]: value }));
    setErrors((previous) => {
      const fieldKey = key as keyof CheckoutInput;
      if (!(fieldKey in previous)) return previous;
      const next = { ...previous };
      delete next[fieldKey];
      return next;
    });
  }

  async function uploadProof(file: File) {
    setFileError(null);

    if (!file.type.startsWith("image/")) {
      setFileError("Please upload an image file (PNG, JPG or WebP).");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setFileError("The image must be 5MB or smaller.");
      return;
    }

    setUploading(true);

    try {
      const body = new FormData();
      body.append("file", file);

      const response = await fetch("/api/uploads/payment-proof", {
        method: "POST",
        body,
      });
      const data = (await response.json().catch(() => null)) as {
        url?: string;
        error?: string;
      } | null;

      if (!response.ok || !data?.url) {
        throw new Error(data?.error || "We could not upload the image. Please try again.");
      }

      setPaymentProofUrl(data.url);
    } catch (error) {
      setFileError(
        error instanceof Error ? error.message : "Upload failed. Please try again.",
      );
    } finally {
      setUploading(false);
    }
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (file) void uploadProof(file);
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    const file = event.dataTransfer.files?.[0];
    if (file) void uploadProof(file);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitError(null);

    const parsed = checkoutSchema.safeParse({
      customerName: form.customerName,
      phone: form.phone,
      city: form.city,
      address: form.address,
      notes: form.notes.trim() || null,
      paymentMethod: form.paymentMethod,
      transactionId: form.transactionId.trim() || null,
      paymentProofUrl,
    });

    if (!parsed.success) {
      const nextErrors: FieldErrors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0];
        if (
          typeof key === "string" &&
          key in form &&
          !nextErrors[key as keyof CheckoutInput]
        ) {
          nextErrors[key as keyof CheckoutInput] = issue.message;
        }
      }

      setErrors(nextErrors);
      setSubmitError("Please fix the highlighted fields and try again.");

      const firstKey = parsed.error.issues[0]?.path[0];
      if (typeof firstKey === "string") {
        window.requestAnimationFrame(() => {
          document.getElementById(firstKey)?.focus();
        });
      }
      return;
    }

    if (items.length === 0) {
      setSubmitError("Your cart is empty. Please add a product before checking out.");
      return;
    }

    setErrors({});
    setSubmitting(true);

    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...parsed.data,
          items: items.map((item) => ({
            productId: item.productId,
            quantity: item.quantity,
            variantId: item.variantId ?? null,
          })),
        }),
      });

      const data = (await response.json().catch(() => null)) as {
        orderNumber?: string;
        error?: string;
      } | null;

      const orderNumber = data?.orderNumber;

      if (!response.ok || !orderNumber) {
        throw new Error(data?.error || "We could not place your order. Please try again.");
      }

      clearCart();
      router.push(`/order/${orderNumber}`);
    } catch (error) {
      setSubmitError(
        error instanceof Error
          ? error.message
          : "Something went wrong while placing your order. Please try again.",
      );
      setSubmitting(false);
    }
  }

  if (!hydrated) {
    return (
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="card h-[520px] animate-pulse" aria-hidden="true" />
        <div className="card h-72 animate-pulse" aria-hidden="true" />
        <p className="sr-only" role="status">
          Loading your cart…
        </p>
      </div>
    );
  }

  if (items.length === 0 && !submitting) {
    return (
      <div className="mx-auto max-w-xl">
        <EmptyState
          icon={<ShoppingBag className="h-6 w-6" />}
          title="Your cart is empty"
          description="Browse our catalog and add a product to continue to checkout."
          action={
            <Link href="/" className="btn-primary">
              Browse products
            </Link>
          }
        />
      </div>
    );
  }

  const requiresPaymentDetails = form.paymentMethod !== "COD";

  // Delivery is free inside Karachi; every other city costs 300 PKR.
  const trimmedCity = form.city.trim();
  const deliveryCharge = trimmedCity && trimmedCity.toLowerCase() !== "karachi" ? 300 : 0;
  const totalPayable = subtotal + deliveryCharge;

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start xl:grid-cols-[minmax(0,1fr)_400px]">
      <form onSubmit={handleSubmit} noValidate className="card space-y-6 p-4 sm:p-6">
        {submitError ? (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-red-400/40 bg-red-400/10 px-3 py-2.5 text-sm text-red-200"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{submitError}</span>
          </div>
        ) : null}

        <fieldset className="space-y-4">
          <legend className="font-display text-base font-extrabold uppercase tracking-tight text-black">
            Delivery Details
          </legend>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="customerName" className="label">
                Full name
              </label>
              <input
                id="customerName"
                name="customerName"
                type="text"
                value={form.customerName}
                onChange={(event) => updateField("customerName", event.target.value)}
                placeholder="e.g. Ahmed Khan"
                autoComplete="name"
                className={cn(
                  "input",
                  errors.customerName && "border-red-400 focus:border-red-400",
                )}
                aria-invalid={Boolean(errors.customerName)}
                aria-describedby={errors.customerName ? "customerName-error" : undefined}
              />
              {errors.customerName ? (
                <p id="customerName-error" className="mt-1 text-xs text-red-300">
                  {errors.customerName}
                </p>
              ) : null}
            </div>

            <div>
              <label htmlFor="phone" className="label">
                Phone number
              </label>
              <input
                id="phone"
                name="phone"
                type="tel"
                inputMode="tel"
                value={form.phone}
                onChange={(event) => updateField("phone", event.target.value)}
                placeholder="0301-2345678"
                autoComplete="tel"
                className={cn("input", errors.phone && "border-red-400 focus:border-red-400")}
                aria-invalid={Boolean(errors.phone)}
                aria-describedby={errors.phone ? "phone-error" : undefined}
              />
              {errors.phone ? (
                <p id="phone-error" className="mt-1 text-xs text-red-300">
                  {errors.phone}
                </p>
              ) : null}
            </div>

            <div>
              <label htmlFor="city" className="label">
                City
              </label>
              <input
                id="city"
                name="city"
                type="text"
                value={form.city}
                onChange={(event) => updateField("city", event.target.value)}
                placeholder="e.g. Lahore"
                autoComplete="address-level2"
                className={cn("input", errors.city && "border-red-400 focus:border-red-400")}
                aria-invalid={Boolean(errors.city)}
                aria-describedby={errors.city ? "city-error" : undefined}
              />
              {errors.city ? (
                <p id="city-error" className="mt-1 text-xs text-red-300">
                  {errors.city}
                </p>
              ) : null}
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="address" className="label">
                Complete address
              </label>
              <textarea
                id="address"
                name="address"
                rows={3}
                value={form.address}
                onChange={(event) => updateField("address", event.target.value)}
                placeholder="House / flat, street, area, landmark, postal code"
                autoComplete="street-address"
                className={cn(
                  "input resize-y",
                  errors.address && "border-red-400 focus:border-red-400",
                )}
                aria-invalid={Boolean(errors.address)}
                aria-describedby={errors.address ? "address-error" : undefined}
              />
              {errors.address ? (
                <p id="address-error" className="mt-1 text-xs text-red-300">
                  {errors.address}
                </p>
              ) : null}
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="notes" className="label">
                Delivery notes (optional)
              </label>
              <textarea
                id="notes"
                name="notes"
                rows={2}
                value={form.notes}
                onChange={(event) => updateField("notes", event.target.value)}
                placeholder="Preferred delivery time, colour preference, anything else we should know"
                className="input resize-y"
              />
            </div>
          </div>
        </fieldset>

        <fieldset>
          <legend className="font-display text-base font-extrabold uppercase tracking-tight text-black">
            Payment Method
          </legend>

          <div className="mt-3 grid gap-2 sm:grid-cols-3">
            {PAYMENT_METHODS.map((method) => {
              const selected = form.paymentMethod === method;

              return (
                <label
                  key={method}
                  className={cn(
                    "flex min-h-[84px] cursor-pointer flex-col gap-2 rounded-xl border p-3 transition-colors focus-within:ring-2 focus-within:ring-accent/50",
                    selected
                      ? "border-accent bg-accent/10"
                      : "border-hairline bg-white/70 hover:border-black/20",
                  )}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    value={method}
                    checked={selected}
                    onChange={() => updateField("paymentMethod", method)}
                    className="sr-only"
                  />
                  <span className="flex items-center justify-between">
                    <span className="text-accent">{PAYMENT_ICONS[method]}</span>
                    <span
                      aria-hidden="true"
                      className={cn(
                        "grid h-4 w-4 place-items-center rounded-full border",
                        selected ? "border-accent bg-accent" : "border-muted/60",
                      )}
                    >
                      {selected ? (
                        <span className="h-1.5 w-1.5 rounded-full bg-navy-950" />
                      ) : null}
                    </span>
                  </span>
                  <span className="block text-sm font-semibold text-black">
                    {PAYMENT_LABELS[method]}
                  </span>
                </label>
              );
            })}
          </div>

          {errors.paymentMethod ? (
            <p className="mt-1 text-xs text-red-300">{errors.paymentMethod}</p>
          ) : null}

          {form.paymentMethod === "COD" ? (
            <p className="mt-3 rounded-lg border border-hairline bg-white/70 px-3 py-2.5 text-sm leading-relaxed text-muted">
              Pay in cash when your order is delivered. Please keep the exact amount ready.
            </p>
          ) : null}

          {form.paymentMethod === "EASYPAISA" ? (
            <div className="mt-3 space-y-1.5 rounded-lg border border-accent/30 bg-accent/5 px-3 py-3 text-sm">
              <p className="font-semibold text-black">
                Send {formatPKR(totalPayable)} to EasyPaisa
              </p>
              <p className="text-muted">
                Account number:{" "}
                <span className="font-semibold tracking-wide text-black">
                  {EASYPAISA_NUMBER}
                </span>
              </p>
              <p className="text-xs leading-relaxed text-muted">
                After sending, enter the transaction ID below and upload a screenshot so we
                can verify your payment faster.
              </p>
            </div>
          ) : null}

          {form.paymentMethod === "BANK_TRANSFER" ? (
            <div className="mt-3 space-y-1.5 rounded-lg border border-accent/30 bg-accent/5 px-3 py-3 text-sm">
              <p className="font-semibold text-black">
                Transfer {formatPKR(totalPayable)} to our bank account
              </p>
              <dl className="grid gap-1">
                <div className="flex items-start justify-between gap-3">
                  <dt className="text-muted">Bank</dt>
                  <dd className="text-right font-medium text-black">{BANK_NAME}</dd>
                </div>
                <div className="flex items-start justify-between gap-3">
                  <dt className="text-muted">Account title</dt>
                  <dd className="text-right font-medium text-black">
                    {BANK_ACCOUNT_TITLE}
                  </dd>
                </div>
                <div className="flex items-start justify-between gap-3">
                  <dt className="text-muted">IBAN</dt>
                  <dd className="break-all text-right font-medium text-black">
                    {BANK_IBAN}
                  </dd>
                </div>
              </dl>
              <p className="text-xs leading-relaxed text-muted">
                Use your name as the transfer reference, then enter the transaction ID and
                upload the receipt below.
              </p>
            </div>
          ) : null}
        </fieldset>

        {requiresPaymentDetails ? (
          <div>
            <label htmlFor="transactionId" className="label">
              Transaction ID / reference{" "}
              <span className="font-normal normal-case text-muted/70">(optional)</span>
            </label>
            <input
              id="transactionId"
              name="transactionId"
              type="text"
              value={form.transactionId}
              onChange={(event) => updateField("transactionId", event.target.value)}
              placeholder="e.g. 1234567890"
              autoComplete="off"
              className={cn(
                "input",
                errors.transactionId && "border-red-400 focus:border-red-400",
              )}
              aria-invalid={Boolean(errors.transactionId)}
              aria-describedby={errors.transactionId ? "transactionId-error" : undefined}
            />
            {errors.transactionId ? (
              <p id="transactionId-error" className="mt-1 text-xs text-red-300">
                {errors.transactionId}
              </p>
            ) : null}
          </div>
        ) : null}

        <div>
          <p className="label">
            Payment proof{" "}
            <span className="font-normal normal-case text-muted/70">(optional)</span>
          </p>

          <div
            onDragOver={(event) => {
              event.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
            className={cn(
              "rounded-xl border border-dashed p-4 transition-colors",
              dragging
                ? "border-accent bg-accent/10"
                : "border-hairline bg-white/70",
            )}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              onChange={handleFileChange}
              className="sr-only"
              aria-label="Upload payment proof"
            />

            {paymentProofUrl ? (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="inline-flex items-center gap-2 text-sm font-medium text-emerald-300">
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  Payment proof uploaded
                </span>
                <button
                  type="button"
                  onClick={() => setPaymentProofUrl(null)}
                  className="btn-ghost"
                >
                  Remove
                </button>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-2 text-center">
                <UploadCloud
                  className={cn("h-7 w-7", uploading ? "animate-pulse text-accent" : "text-muted")}
                  aria-hidden="true"
                />
                <p className="text-sm font-medium text-black">
                  Drag &amp; drop a payment screenshot
                </p>
                <p className="text-xs text-muted">PNG, JPG, WebP or GIF · max 5MB</p>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading}
                  className="btn-secondary mt-1"
                >
                  {uploading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      Uploading…
                    </>
                  ) : (
                    "Choose file"
                  )}
                </button>
              </div>
            )}
          </div>

          {fileError ? (
            <p role="alert" className="mt-1 text-xs text-red-300">
              {fileError}
            </p>
          ) : null}
        </div>

        <div className="space-y-3 border-t border-hairline pt-4">
          <button
            type="submit"
            disabled={submitting || uploading}
            className="btn-primary w-full text-base"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Placing order…
              </>
            ) : (
              `Place Order · ${formatPKR(totalPayable)}`
            )}
          </button>
          <p className="flex items-start gap-2 text-xs leading-relaxed text-muted">
            <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent" aria-hidden="true" />
            Your details are used only to deliver this order. No card or bank credentials
            are collected on this site.
          </p>
        </div>
      </form>

      <aside className="space-y-3 lg:sticky lg:top-24">
        <OrderSummary items={items} subtotal={subtotal} deliveryCharge={deliveryCharge} />
        <div className="card flex items-start gap-2 p-4 text-xs leading-relaxed text-muted">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
          <p>
            Need help with your order? Message us on WhatsApp after placing it and we will
            confirm the delivery details with you.
          </p>
        </div>
      </aside>
    </div>
  );
}
