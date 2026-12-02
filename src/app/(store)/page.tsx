import HeroBanner from "@/components/store/HeroBanner";
import Storefront from "@/components/store/Storefront";
import { getProducts } from "@/lib/catalog";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const products = await getProducts();

  return (
    <div className="space-y-2">
      <HeroBanner />
      <Storefront products={products} />
    </div>
  );
}
