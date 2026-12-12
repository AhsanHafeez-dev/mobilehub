import Link from "next/link";
import { ArrowUpRight, Facebook, Instagram, MessageCircle, Phone, ShieldCheck, Truck } from "lucide-react";

const quickLinks = [
  { href: "/", label: "Home" },
  { href: "/#catalog", label: "Shop All Products" },
  { href: "/checkout", label: "Checkout" },
];

function TikTokIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.3 0 .59.04.88.1V9.01a6.33 6.33 0 0 0-.88-.06 6.34 6.34 0 0 0-6.34 6.34 6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.34-6.34V8.69a8.18 8.18 0 0 0 4.78 1.52V6.75a4.85 4.85 0 0 1-1.02-.06z" />
    </svg>
  );
}

export default function Footer() {
  const year = new Date().getFullYear();
  const whatsappHref = "https://wa.me/923719375909";

  return (
    <footer className="mt-16 border-t border-hairline bg-navy-950">
      <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-4">
          <div className="lg:col-span-2">
            <Link
              href="/"
              className="inline-flex items-center gap-2 font-display text-xl font-extrabold uppercase tracking-tight text-black"
            >
              <span
                aria-hidden="true"
                className="grid h-9 w-9 place-items-center rounded-lg bg-accent text-lg font-black text-white"
              >
                A
              </span>
              ABBASI COMMUNICATION
            </Link>
            <p className="mt-2 font-display text-sm font-semibold uppercase tracking-wide text-black">
              Sab se sasti dukan
            </p>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-muted">
              Genuine mobile phones and accessories at the best prices. Delivery across Pakistan.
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
            <h2 className="font-display text-sm font-extrabold uppercase tracking-wide text-black">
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
            <h2 className="font-display text-sm font-extrabold uppercase tracking-wide text-black">
              Contact
            </h2>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] items-center gap-2 text-muted transition-colors hover:text-accent"
                >
                  <MessageCircle className="h-4 w-4 text-accent" aria-hidden="true" />
                  <span>WhatsApp: 0371 9375909</span>
                </a>
              </li>
              <li>
                <a
                  href="tel:+923719375909"
                  className="inline-flex min-h-[44px] items-center gap-2 text-muted transition-colors hover:text-accent"
                >
                  <Phone className="h-4 w-4 text-accent" aria-hidden="true" />
                  <span>0371 9375909</span>
                </a>
              </li>
              <li>
                <a
                  href="https://www.facebook.com/share/19qgsfByrF/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] items-center gap-2 text-muted transition-colors hover:text-accent"
                >
                  <Facebook className="h-4 w-4 text-accent" aria-hidden="true" />
                  <span>Facebook</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </li>
              <li>
                <a
                  href="https://www.instagram.com/abbasi.communication01?dlrf=emZseWs3eTM1Zm04"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] items-center gap-2 text-muted transition-colors hover:text-accent"
                >
                  <Instagram className="h-4 w-4 text-accent" aria-hidden="true" />
                  <span>Instagram</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </li>
              <li>
                <a
                  href="https://tiktok.com/@sabsesastidukan"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] items-center gap-2 text-muted transition-colors hover:text-accent"
                >
                  <TikTokIcon className="h-4 w-4 text-accent" />
                  <span>TikTok: @sabsesastidukan</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-8 border-t border-hairline pt-6">
          <p className="text-center font-display text-2xl font-black uppercase tracking-tight text-black sm:text-3xl">
            Sab se sasti dukan
          </p>
          <p className="mt-3 text-center text-xs text-muted">
            © {year} ABBASI COMMUNICATION. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}
