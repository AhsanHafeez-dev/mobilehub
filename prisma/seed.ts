import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const products = [
  {
    name: "iPhone 15 ProMax 256GB",
    slug: "iphone-15-promax-256gb",
    description:
      "Titanium body, A17 Pro chip, 48MP camera system and a 6.7-inch Super Retina XDR display. PTA approved with official warranty.",
    price: 419000,
    category: "SMARTPHONES",
    imageUrl: "/images/products/smartphone.svg",
    inStock: true,
  },
  {
    name: "Samsung Galaxy S24 Ultra 512GB",
    slug: "samsung-galaxy-s24-ultra-512gb",
    description:
      "200MP camera, built-in S Pen, 7-inch AMOLED display and a 5000mAh battery for all-day flagship performance.",
    price: 489000,
    category: "SMARTPHONES",
    imageUrl: "/images/products/smartphone-alt.svg",
    inStock: true,
  },
  {
    name: "Anker 65W GaN Charger",
    slug: "anker-65w-gan-charger",
    description:
      "Compact 3-port GaN wall charger with PowerIQ 3.0 for phones, tablets and laptops.",
    price: 12500,
    category: "CHARGERS_CABLES",
    imageUrl: "/images/products/charger.svg",
    inStock: true,
  },
  {
    name: "Baseus 100W Type-C Cable 1.5m",
    slug: "baseus-100w-type-c-cable-1-5m",
    description:
      "Braided 100W USB-C to USB-C cable with smart chip, fast charging and reinforced connectors.",
    price: 3500,
    category: "CHARGERS_CABLES",
    imageUrl: "/images/products/cable.svg",
    inStock: false,
  },
  {
    name: "Apple AirPods Pro 2",
    slug: "apple-airpods-pro-2",
    description:
      "Adaptive Audio, active noise cancellation, transparency mode and up to 30 hours of listening time with the case.",
    price: 62900,
    category: "EARBUDS_AUDIO",
    imageUrl: "/images/products/earbuds.svg",
    inStock: true,
  },
  {
    name: "JBL Tune 770NC",
    slug: "jbl-tune-770nc",
    description:
      "Wireless over-ear headphones with JBL Pure Bass Sound, adaptive noise cancelling and 70-hour battery life.",
    price: 24999,
    category: "EARBUDS_AUDIO",
    imageUrl: "/images/products/headphones.svg",
    inStock: true,
  },
  {
    name: "Spigen Tough Armor Case",
    slug: "spigen-tough-armor-case",
    description:
      "Dual-layer protection, Air Cushion technology, raised bezels and an integrated kickstand.",
    price: 8500,
    category: "CASES_COVERS",
    imageUrl: "/images/products/case.svg",
    inStock: true,
  },
  {
    name: "Apple Watch Series 9 45mm",
    slug: "apple-watch-series-9-45mm",
    description:
      "Retina display, S9 SiP, Double Tap gesture, advanced health sensors and cellular connectivity.",
    price: 139000,
    category: "SMARTWATCHES",
    imageUrl: "/images/products/watch.svg",
    inStock: true,
  },
];

async function main() {
  for (const product of products) {
    await prisma.product.upsert({
      where: { slug: product.slug },
      update: product,
      create: product,
    });
  }

  console.log(`Seeded ${products.length} products.`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
