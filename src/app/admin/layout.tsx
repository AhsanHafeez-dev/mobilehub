import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: {
    default: "Admin",
    template: "%s · Admin",
  },
};

export default function AdminRootLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-navy-900 font-sans text-black [color-scheme:light] selection:bg-accent selection:text-white">
      {children}
    </div>
  );
}
