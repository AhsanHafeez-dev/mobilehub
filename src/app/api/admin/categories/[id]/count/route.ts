import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";
import { prisma } from "@/lib/prisma";
import { requireAdminApi } from "@/lib/auth";

export async function GET(_request: Request, { params }: { params: { id: string } }) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;
  try {
    const category = await prisma.category.findUnique({ where: { id: params.id }, select: { slug: true } });
    if (!category) return NextResponse.json({ error: "Category not found." }, { status: 404 });
    const count = await prisma.product.count({ where: { category: category.slug } });
    return NextResponse.json({ count });
  } catch (error) {
    console.error("Failed to count category products", error);
    return NextResponse.json({ error: "Could not load category usage." }, { status: 500 });
  }
}
