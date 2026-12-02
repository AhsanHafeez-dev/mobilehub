import { NextRequest, NextResponse } from "next/server";
import { getProducts } from "@/lib/catalog";
import { CATEGORIES, type Category } from "@/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const category = request.nextUrl.searchParams.get("category")?.trim() ?? "";
  const includeOutOfStock =
    request.nextUrl.searchParams.get("includeOutOfStock") === "true";

  // An unknown category can never match a product, so short-circuit instead of
  // silently returning the whole catalog.
  if (category && !CATEGORIES.includes(category as Category)) {
    return NextResponse.json({ products: [] });
  }

  try {
    const allProducts = await getProducts();

    const products = allProducts.filter((product) => {
      if (!includeOutOfStock && !product.inStock) return false;
      if (category && product.category !== category) return false;
      return true;
    });

    return NextResponse.json({ products });
  } catch (error) {
    console.error("Failed to load products", error);
    return NextResponse.json(
      { error: "Unable to load products right now." },
      { status: 500 },
    );
  }
}
