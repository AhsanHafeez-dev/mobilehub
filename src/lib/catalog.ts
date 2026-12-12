import { prisma } from "@/lib/prisma";
import type { Product } from "@/types";

const demoProducts: Product[] = [
  {
    id: "demo-iphone-15-pro-max",
    name: "iPhone 15 Pro Max 256GB",
    slug: "iphone-15-pro-max-256gb",
    description:
      "Titanium design, A17 Pro chip, 48MP camera system and a 6.7-inch Super Retina XDR display. PTA approved with official warranty.",
    price: 419000,
    category: "SMARTPHONES",
    imageUrl: "/images/products/smartphone.svg",
    cloudinaryPublicId: null,
    inStock: true,
    discountPercent: null,
    variants: [],
  },
  {
    id: "demo-galaxy-s24-ultra",
    name: "Samsung Galaxy S24 Ultra 512GB",
    slug: "samsung-galaxy-s24-ultra-512gb",
    description:
      "Flagship Galaxy with 200MP camera, built-in S Pen, 7-inch AMOLED display and all-day battery life.",
    price: 489000,
    category: "SMARTPHONES",
    imageUrl: "/images/products/smartphone-alt.svg",
    cloudinaryPublicId: null,
    inStock: true,
    discountPercent: null,
    variants: [],
  },
  {
    id: "demo-anker-65w-charger",
    name: "Anker 65W GaN Charger",
    slug: "anker-65w-gan-charger",
    description:
      "Compact 3-port GaN wall charger with PowerIQ 3.0. Charges phones, tablets and laptops at full speed.",
    price: 12500,
    category: "CHARGERS_CABLES",
    imageUrl: "/images/products/charger.svg",
    cloudinaryPublicId: null,
    inStock: true,
    discountPercent: null,
    variants: [],
  },
  {
    id: "demo-baseus-cable",
    name: "Baseus 100W Type-C Cable 1.5m",
    slug: "baseus-100w-type-c-cable-1-5m",
    description:
      "Braided 100W USB-C to USB-C cable with smart chip, fast charge support and reinforced connectors.",
    price: 3500,
    category: "CHARGERS_CABLES",
    imageUrl: "/images/products/cable.svg",
    cloudinaryPublicId: null,
    inStock: false,
    discountPercent: null,
    variants: [],
  },
  {
    id: "demo-airpods-pro-2",
    name: "Apple AirPods Pro 2",
    slug: "apple-airpods-pro-2",
    description:
      "Adaptive Audio, active noise cancellation, transparency mode and up to 30 hours of listening time with the case.",
    price: 62900,
    category: "EARBUDS_AUDIO",
    imageUrl: "/images/products/earbuds.svg",
    cloudinaryPublicId: null,
    inStock: true,
    discountPercent: null,
    variants: [],
  },
  {
    id: "demo-jbl-tune-770nc",
    name: "JBL Tune 770NC",
    slug: "jbl-tune-770nc",
    description:
      "Wireless over-ear headphones with JBL Pure Bass Sound, adaptive noise cancelling and 70-hour battery life.",
    price: 24999,
    category: "EARBUDS_AUDIO",
    imageUrl: "/images/products/headphones.svg",
    cloudinaryPublicId: null,
    inStock: true,
    discountPercent: null,
    variants: [],
  },
  {
    id: "demo-spigen-case",
    name: "Spigen Tough Armor Case",
    slug: "spigen-tough-armor-case",
    description:
      "Dual-layer protection with Air Cushion technology, raised bezels and a kickstand for everyday durability.",
    price: 8500,
    category: "CASES_COVERS",
    imageUrl: "/images/products/case.svg",
    cloudinaryPublicId: null,
    inStock: true,
    discountPercent: null,
    variants: [],
  },
  {
    id: "demo-apple-watch-s9",
    name: "Apple Watch Series 9 45mm",
    slug: "apple-watch-series-9-45mm",
    description:
      "Bright Retina display, S9 SiP, Double Tap gesture, advanced health sensors and cellular connectivity.",
    price: 139000,
    category: "SMARTWATCHES",
    imageUrl: "/images/products/watch.svg",
    cloudinaryPublicId: null,
    inStock: true,
    discountPercent: null,
    variants: [],
  },
];

function shouldUseDemoData(): boolean {
  return (
    process.env.DEMO_MODE === "true" ||
    (!process.env.DATABASE_URL && process.env.NODE_ENV !== "production")
  );
}

function canFallbackToDemo(): boolean {
  return shouldUseDemoData() || process.env.NODE_ENV !== "production";
}

export async function getProducts(): Promise<Product[]> {
  if (shouldUseDemoData()) return demoProducts;

  try {
    return await prisma.product.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        variants: {
          orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
        },
      },
    });
  } catch (error) {
    if (canFallbackToDemo()) {
      console.warn("Using demo products because the database is unavailable", error);
      return demoProducts;
    }
    throw error;
  }
}

export async function getProductBySlug(slug: string): Promise<Product | null> {
  if (shouldUseDemoData()) {
    return demoProducts.find((product) => product.slug === slug) ?? null;
  }

  return prisma.product.findUnique({
    where: { slug },
    include: {
      variants: {
        orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      },
    },
  });
}

export { demoProducts };
