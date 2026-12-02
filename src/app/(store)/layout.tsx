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
    </div>
  );
}
