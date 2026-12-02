import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Lock, ShieldCheck } from "lucide-react";
import CheckoutForm from "@/components/store/CheckoutForm";

export const metadata: Metadata = {
  title: "Checkout",
  description: "Enter your delivery details to complete your order.",
};

export default function CheckoutPage() {
  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <Link
          href="/"
          className="inline-flex min-h-[44px] items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted transition-colors hover:text-accent"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Continue shopping
        </Link>

        <h1 className="font-display text-3xl font-black uppercase leading-tight tracking-tight text-white sm:text-4xl">
          Secure Checkout
        </h1>

        <p className="max-w-2xl text-sm leading-relaxed text-muted">
          Add your delivery details below. We will confirm your order on WhatsApp or by
          phone before dispatch. Shipping is calculated at delivery.
        </p>

        <p className="inline-flex items-center gap-2 rounded-full border border-hairline bg-navy-800 px-3 py-1.5 text-xs font-medium text-muted">
          <Lock className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
          Cash on delivery available — no online payment required
          <ShieldCheck className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
        </p>
      </header>

      <CheckoutForm />
    </div>
  );
}
