import CartDrawer from "@/components/store/CartDrawer";
import Footer from "@/components/store/Footer";
import Header from "@/components/store/Header";
import type { ReactNode } from "react";

export default function StoreLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-navy">
      <Header />

      <main className="flex-1">
        <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
          {children}
        </div>
      </main>

      <Footer />
      <CartDrawer />

      <div className="floating-whatsapp">
        <a
          href="https://wa.me/923719375909"
          target="_blank"
          rel="noopener noreferrer"
          className="whatsapp-fab"
          aria-label="WhatsApp us on 0371 9375909"
        >
          <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M13.85 19.05h1.26l2.75-6.18 1.12 3.05L9. 07 6.14l-3.06 1.12-.92-2.85L3.83 4.95l2.06-1.05.88-3.55 5.58 1.16L16.73 7.3l1.35 3.46z"/><circle cx="12" cy="12" r="10"/><path d="M8.2 14q0-1.2.9-2.1t2.1-.9q.9 0 2.1.9t.9 2.1q0 1.2-.9 2.1t-2.1.9M12 20q0 2.9-1 5.5t-3.5 2.6q-1.5-1.5-2.6-3.5t-2.6-3.5q-1.5 1.5-3.5 2.6t-2.6 3.5q-1 1.5-2.6 3.5t-3.5 1.5q-2.9 0-5.5-1t-3.5-2.6q1.5 1.5 3.5 2.6t3.5 2.6t2.6-3.5q1.5-1.5 2.6-3.5t3.5-2.6q1 1.5 2.6 3.5t3.5 2.6q2.9 0 5.5 1t3.5-2.6q-1.5-1.5-2.6-3.5t-3.5-2.6q-1.5 1.5-3.5 2.6t-2.6 3.5q1 1.5 2.6 3.5t3.5 2.6zm0-6q1.1 0 1.9.4t.9.9q0 .5-.4 1t-1 .9q-.5 0-1-.4t-1-.9q0-.5.4-1t1-.9q.5 0 1 .4t1 .9m0-8q-1.1 0-1.9-.4t-.9-.9q0-.5.4-1t1-.9q.5 0 1 .4t1 .9q0 1.1-.4 1.9t-.9.9q0 .5-.4 1t-1 .9m-5.4 8.2q-1.1 0-1.9-.4t-.9-.9q0-.5.4-1t1-.9q.5 0 1 .4t1 .9q0 1.1-.4 1.9t-.9.9q-.5 0-1 .4t-1 .9m5.4-8.2q1.1 0 1.9.4t.9.9q0 .5-.4 1t-1 .9q-.5 0-1 .4t-1 .9q0-.5.4-1t1-.9zm1.6 7.6q0-.7.3-1.3t.9-.6q.5 0 .9.2t.8.6q.4.3.5.8q.2.5.2 1l-.1.3q0 .7-.3 1.3t-.9.6q-.5 0-.9-.2t-.8-.6q-.4-.3-.5-.8q-.2-.5-.2-1l.1-.3q0-.7.3-1.3t.9-.6q.5 0 .9.2t.8.6q.4.3.5.8q.2.5.2 1z"/></svg>
        </a>
      </div>;
    </div>
  );
}
