import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight, PackageCheck, ShieldCheck, Truck } from "lucide-react";
import ProductCard from "@/components/store/ProductCard";
import ProductImage from "@/components/store/ProductImage";
import ProductPurchasePanel from "@/components/store/ProductPurchasePanel";
import { getProductBySlug, getProducts } from "@/lib/catalog";
import { categoryLabel, cn, discountedPrice, formatPKR, hasDiscount } from "@/lib/utils";

export const dynamic = "force-dynamic";

interface ProductPageProps {
  params: { slug: string };
}

export async function generateMetadata({
  params,
}: ProductPageProps): Promise<Metadata> {
  const product = await getProductBySlug(params.slug);

  if (!product) {
    return { title: "Product not found" };
  }

  return {
    title: product.name,
    description: product.description.slice(0, 160),
  };
}

export default async function ProductPage({ params }: ProductPageProps) {
  const product = await getProductBySlug(params.slug);

  if (!product) {
    notFound();
  }

  const allProducts = await getProducts();
  const related = allProducts
    .filter((item) => item.id !== product.id)
    .sort((a, b) => {
      const aSame = a.category === product.category ? 0 : 1;
      const bSame = b.category === product.category ? 0 : 1;
      return aSame - bSame;
    })
    .slice(0, 4);

  const showDiscount = hasDiscount(product.discountPercent);
  const salePrice = discountedPrice(product.price, product.discountPercent);

  const specs = [
    { label: "Category", value: categoryLabel(product.category) },
    {
      label: "Stock status",
      value: product.inStock ? "In stock — ready to ship" : "Currently out of stock",
    },
    { label: "Price", value: formatPKR(salePrice) },
    ...(showDiscount ? [{ label: "Discount", value: `${product.discountPercent}% off (was ${formatPKR(product.price)})` }] : []),
    { label: "Product code", value: product.slug.toUpperCase() },
    { label: "Delivery", value: "2–5 working days across Pakistan" },
    { label: "Payment", value: "Cash on delivery, EasyPaisa or bank transfer" },
  ];

  return (
    <div className="space-y-12">
      <nav aria-label="Breadcrumb" className="text-xs">
        <ol className="flex flex-wrap items-center gap-1.5 text-muted">
          <li>
            <Link href="/" className="transition-colors hover:text-accent">
              Home
            </Link>
          </li>
          <li aria-hidden="true">
            <ChevronRight className="h-3.5 w-3.5" />
          </li>
          <li>
            <Link href="/#catalog" className="transition-colors hover:text-accent">
              {categoryLabel(product.category)}
            </Link>
          </li>
          <li aria-hidden="true">
            <ChevronRight className="h-3.5 w-3.5" />
          </li>
          <li aria-current="page" className="line-clamp-1 font-medium text-black">
            {product.name}
          </li>
        </ol>
      </nav>

      <div className="grid gap-8 lg:grid-cols-2 lg:gap-10">
        <div className="relative self-start overflow-hidden rounded-2xl border border-hairline bg-navy-800">
          <ProductImage
            src={product.imageUrl}
            alt={product.name}
            priority
            sizes="(max-width: 1024px) 100vw, 50vw"
            containerClassName="aspect-square w-full"
          />
          <div className="absolute left-3 top-3 flex flex-wrap gap-2">
            <span className="badge border-accent/40 bg-white/90 text-accent backdrop-blur">
              {categoryLabel(product.category)}
            </span>
            <span
              className={cn(
                "badge backdrop-blur",
                product.inStock
                  ? "border-emerald-400/40 bg-emerald-400/10 text-emerald-300"
                  : "border-red-400/40 bg-red-400/10 text-red-300",
              )}
            >
              {product.inStock ? "In Stock" : "Out of Stock"}
            </span>
          </div>
        </div>

        <div className="space-y-5">
          <div className="space-y-2">
            <p className="font-marker text-lg text-accent">
              {product.inStock ? "Ready to ship" : "Restocking soon"}
            </p>
            <h1 className="font-display text-3xl font-black uppercase leading-tight tracking-tight text-black sm:text-4xl">
              {product.name}
            </h1>
          </div>

          <div>
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <p className="font-display text-3xl font-extrabold text-accent sm:text-4xl">
                {formatPKR(salePrice)}
              </p>
              {showDiscount ? (
                <span className="text-lg text-muted line-through">{formatPKR(product.price)}</span>
              ) : null}
            </div>
            {showDiscount ? (
              <span className="mt-2 inline-flex rounded-md bg-emerald-500/15 px-2 py-1 text-xs font-semibold text-emerald-300">
                -{product.discountPercent}% OFF
              </span>
            ) : null}
          </div>

          <p className="text-sm leading-relaxed text-muted sm:text-base">
            {product.description}
          </p>

          <ProductPurchasePanel product={product} />

          <div className="grid gap-3 rounded-xl border border-hairline bg-white p-3 text-xs text-muted sm:grid-cols-3">
            <span className="inline-flex items-center gap-2">
              <Truck className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
              Nationwide delivery
            </span>
            <span className="inline-flex items-center gap-2">
              <PackageCheck className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
              Genuine products
            </span>
            <span className="inline-flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
              Secure checkout
            </span>
          </div>

          <section aria-labelledby="product-specs-title" className="card p-4 sm:p-5">
            <h2
              id="product-specs-title"
              className="font-display text-base font-extrabold uppercase tracking-tight text-black"
            >
              Specifications
            </h2>
            <dl className="mt-3 divide-y divide-white/10 text-sm">
              {specs.map((spec) => (
                <div
                  key={spec.label}
                  className="flex items-start justify-between gap-4 py-2 first:pt-0 last:pb-0"
                >
                  <dt className="shrink-0 text-muted">{spec.label}</dt>
                  <dd className="text-right font-medium text-black">{spec.value}</dd>
                </div>
              ))}
            </dl>
          </section>
        </div>
      </div>

      {related.length > 0 ? (
        <section aria-labelledby="related-title" className="border-t border-hairline pt-8">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="font-marker text-base text-accent">Keep exploring</p>
              <h2 id="related-title" className="section-title mt-1">
                You May Also Like
              </h2>
            </div>
            <Link
              href="/#catalog"
              className="hidden text-xs font-semibold uppercase tracking-wide text-accent transition-colors hover:text-black sm:inline-flex"
            >
              View all
            </Link>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4">
            {related.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
