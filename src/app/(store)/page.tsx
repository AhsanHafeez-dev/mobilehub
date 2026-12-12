import HeroBanner from "@/components/store/HeroBanner";
import Storefront from "@/components/store/Storefront";
import { getProducts } from "@/lib/catalog";
import { getCategoryRecords } from "@/lib/categories";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [products, categories] = await Promise.all([getProducts(), getCategoryRecords()]);

  return (
    <div className="space-y-2">
      <HeroBanner />
      <Storefront products={products} categories={categories} />
    </div>
  );
}
