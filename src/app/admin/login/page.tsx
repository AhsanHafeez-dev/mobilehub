import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Loader2 } from "lucide-react";
import { isAdminAuthenticated } from "@/lib/auth";
import { AdminLoginForm } from "@/components/admin/AdminLoginForm";

export const metadata: Metadata = {
  title: "Sign in",
};

function LoginFallback() {
  return (
    <div className="flex w-full max-w-md flex-col items-center gap-4 rounded-2xl border border-hairline bg-navy-800/90 p-10">
      <Loader2 className="h-6 w-6 animate-spin text-accent" aria-hidden="true" />
      <p className="text-sm text-muted">Loading sign-in…</p>
    </div>
  );
}

export default async function AdminLoginPage() {
  if (await isAdminAuthenticated()) {
    redirect("/admin");
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-10 sm:py-16">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 left-1/2 h-80 w-[36rem] -translate-x-1/2 rounded-full bg-accent/10 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 right-0 h-72 w-72 rounded-full bg-navy-600/40 blur-3xl"
      />
      <div className="relative z-10 w-full max-w-md">
        <Suspense fallback={<LoginFallback />}>
          <AdminLoginForm />
        </Suspense>
      </div>
    </main>
  );
}
