import type { Metadata } from "next";
import Storefront from "@/components/store/Storefront";
import { getProducts } from "@/lib/catalog";
import { getCategoryRecords } from "@/lib/categories";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Products",
  description: "Browse all products.",
};

export default async function ProductsPage() {
  const [products, categories] = await Promise.all([getProducts(), getCategoryRecords()]);
  return (
    <div className="space-y-2">
      <div className="pt-2">
        <p className="font-marker text-base text-accent">Catalog</p>
        <h1 className="section-title mt-1">All Products</h1>
        <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-muted">Browse our full range and open a product for full details.</p>
      </div>
      <Storefront products={products} categories={categories} />
    </div>
  );
}
