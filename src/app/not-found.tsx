import Link from "next/link";
import { ArrowLeft, Smartphone } from "lucide-react";

export default function NotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-navy px-4 py-16">
      <div className="card w-full max-w-lg p-8 text-center sm:p-12">
        <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full border border-accent/40 bg-accent/10 text-accent">
          <Smartphone className="h-7 w-7" aria-hidden="true" />
        </div>
        <p className="font-marker text-2xl text-accent">404</p>
        <h1 className="mt-2 font-display text-3xl font-extrabold uppercase tracking-tight text-white">
          Page not found
        </h1>
        <p className="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-muted">
          The product or page you are looking for may have been moved or sold out.
        </p>
        <Link href="/" className="btn-primary mt-8 inline-flex">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to store
        </Link>
      </div>
    </main>
  );
}
