import type { Metadata } from "next";
import { AlertTriangle } from "lucide-react";
import { prisma } from "@/lib/prisma";
import type { Product } from "@/types";
import { ProductManager } from "@/components/admin/ProductManager";
import { getCategoryRecords } from "@/lib/categories";
import type { CategoryRecord } from "@/types";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Products",
};

export default async function AdminProductsPage() {
  let products: Product[] = [];
  let categories: CategoryRecord[] = [];
  let loadError: string | null = null;

  try {
    categories = await getCategoryRecords();
    const rows = await prisma.product.findMany({
      orderBy: { createdAt: "desc" },
      include: { variants: { orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] } },
    });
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
      discountPercent: product.discountPercent ?? null,
      createdAt: product.createdAt.toISOString(),
      updatedAt: product.updatedAt.toISOString(),
      variants: product.variants.map((v) => ({
        id: v.id,
        productId: v.productId,
        color: v.color,
        size: v.size,
        imageUrl: v.imageUrl,
        cloudinaryPublicId: v.cloudinaryPublicId,
        inStock: v.inStock,
        price: v.price,
        sortOrder: v.sortOrder,
        createdAt: v.createdAt.toISOString(),
        updatedAt: v.updatedAt.toISOString(),
      })),
    }));
  } catch (error) {
    console.error("Failed to load products", error);
    loadError = "Products could not be loaded. Check the database connection and refresh the page.";
  }

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-2xl font-semibold tracking-tight text-black sm:text-3xl">
          Products
        </h1>
        <p className="mt-1 text-sm text-muted">
          Manage your catalog, pricing and stock availability.
        </p>
      </header>

      {loadError ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-amber-500/40 bg-amber-50 px-3.5 py-3 text-xs text-black"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="leading-relaxed">{loadError}</span>
        </div>
      ) : null}

      <ProductManager initialProducts={products} categories={categories} />
    </div>
  );
}
