import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";
import { prisma } from "@/lib/prisma";
import { requireAdminApi } from "@/lib/auth";
import { categorySchema } from "@/lib/validation";
import { categorySlugFromName, getCategoryRecords } from "@/lib/categories";

export async function GET() {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;
  const categories = await getCategoryRecords();
  return NextResponse.json({ categories });
}

export async function POST(request: Request) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const body = await request.json().catch(() => null);
  const parsed = categorySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid category data." }, { status: 400 });
  }

  const name = parsed.data.name.trim();
  const slug = categorySlugFromName(name);
  if (!slug) return NextResponse.json({ error: "Category name is invalid." }, { status: 400 });

  try {
    const existing = await prisma.category.findFirst({ where: { OR: [{ slug }, { name: { equals: name, mode: "insensitive" } }] } });
    if (existing) {
      return NextResponse.json({ error: "A category with this name already exists." }, { status: 409 });
    }
    const max = await prisma.category.aggregate({ _max: { sortOrder: true } });
    const category = await prisma.category.create({ data: { name, slug, sortOrder: (max._max.sortOrder ?? 0) + 10 } });
    return NextResponse.json({ category }, { status: 201 });
  } catch (error) {
    console.error("Failed to create category", error);
    return NextResponse.json({ error: "Could not create the category." }, { status: 500 });
  }
}
