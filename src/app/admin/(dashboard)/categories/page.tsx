import type { Metadata } from "next";
import { AlertTriangle } from "lucide-react";
import { CategoryManager } from "@/components/admin/CategoryManager";
import { getCategoryRecords } from "@/lib/categories";
import type { CategoryRecord } from "@/types";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Categories",
};

export default async function AdminCategoriesPage() {
  let categories: CategoryRecord[] = [];
  let loadError: string | null = null;

  try {
    categories = await getCategoryRecords();
  } catch (error) {
    console.error("Failed to load admin categories", error);
    loadError = "Could not load categories. You can still try adding one, but please check the database connection.";
  }

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-2xl font-semibold tracking-tight text-black sm:text-3xl">Categories</h1>
        <p className="mt-1 text-sm text-muted">Manage product categories used across the store.</p>
      </header>

      {loadError ? (
        <div role="alert" className="flex items-start gap-2 rounded-xl border border-amber-500/40 bg-amber-50 px-3.5 py-3 text-xs text-black">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="leading-relaxed">{loadError}</span>
        </div>
      ) : null}

      <CategoryManager initialCategories={categories} />
    </div>
  );
}
