import Link from "next/link";
import { ArrowUpRight, MessageCircle, ShieldCheck, Truck } from "lucide-react";
import { STORE_NAME } from "@/lib/constants";
import { whatsappLink } from "@/lib/orders";

const quickLinks = [
  { href: "/", label: "Home" },
  { href: "/#catalog", label: "Shop All Products" },
  { href: "/checkout", label: "Checkout" },
];

export default function Footer() {
  const year = new Date().getFullYear();
  const whatsappHref = whatsappLink(
    `Hello ${STORE_NAME}! I have a question about a product.`,
  );

  return (
    <footer className="mt-16 border-t border-hairline bg-navy-950">
      <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-4">
          <div className="lg:col-span-2">
            <Link
              href="/"
              className="inline-flex items-center gap-2 font-display text-xl font-extrabold uppercase tracking-tight text-white"
            >
              <span
                aria-hidden="true"
                className="grid h-9 w-9 place-items-center rounded-lg bg-accent text-lg font-black text-navy-950"
              >
                {STORE_NAME.charAt(0).toUpperCase()}
              </span>
              {STORE_NAME}
            </Link>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-muted">
              Genuine smartphones and mobile accessories, delivered anywhere in Pakistan.
              Cash on delivery, EasyPaisa and bank transfer accepted.
            </p>

            <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-muted">
              <span className="inline-flex items-center gap-1.5">
                <Truck className="h-4 w-4 text-accent" aria-hidden="true" />
                Nationwide delivery
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-accent" aria-hidden="true" />
                Genuine products
              </span>
            </div>
          </div>

          <nav aria-label="Quick links">
            <h2 className="font-display text-sm font-extrabold uppercase tracking-wide text-white">
              Quick Links
            </h2>
            <ul className="mt-3 space-y-2">
              {quickLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="inline-flex min-h-[44px] items-center text-sm text-muted transition-colors hover:text-accent"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div>
            <h2 className="font-display text-sm font-extrabold uppercase tracking-wide text-white">
              Need Help?
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-muted">
              Message us on WhatsApp for product availability, order updates or delivery
              questions.
            </p>
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-hairline bg-navy-800 px-4 py-2 text-sm font-semibold text-white transition-colors hover:border-accent/60 hover:text-accent"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              Chat on WhatsApp
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>
        </div>

        <div className="mt-8 flex flex-col gap-2 border-t border-hairline pt-6 text-xs text-muted sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {year} {STORE_NAME}. All rights reserved.
          </p>
          <p>Prices in PKR. Shipping is calculated at delivery.</p>
        </div>
      </div>
    </footer>
  );
}
