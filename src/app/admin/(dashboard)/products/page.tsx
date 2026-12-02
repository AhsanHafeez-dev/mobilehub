import type { Metadata } from "next";
import { AlertTriangle } from "lucide-react";
import { prisma } from "@/lib/prisma";
import type { Product } from "@/types";
import { ProductManager } from "@/components/admin/ProductManager";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Products",
};

export default async function AdminProductsPage() {
  let products: Product[] = [];
  let loadError: string | null = null;

  try {
    const rows = await prisma.product.findMany({ orderBy: { createdAt: "desc" } });
    products = rows.map((product) => ({
      id: product.id,
      name: product.name,
      slug: product.slug,
      description: product.description,
      price: product.price,
      category: product.category,
      imageUrl: product.imageUrl,
      cloudinaryPublicId: product.cloudinaryPublicId,
      inStock: product.inStock,
      createdAt: product.createdAt.toISOString(),
      updatedAt: product.updatedAt.toISOString(),
    }));
  } catch (error) {
    console.error("Failed to load products", error);
    loadError = "Products could not be loaded. Check the database connection and refresh the page.";
  }

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-2xl font-semibold tracking-tight text-white sm:text-3xl">
          Products
        </h1>
        <p className="mt-1 text-sm text-muted">
          Manage your catalog, pricing and stock availability.
        </p>
      </header>

      {loadError ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-amber-400/30 bg-amber-400/10 px-3.5 py-3 text-xs text-amber-200"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="leading-relaxed">{loadError}</span>
        </div>
      ) : null}

      <ProductManager initialProducts={products} />
    </div>
  );
}
