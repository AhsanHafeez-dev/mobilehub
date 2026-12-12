import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";
import { prisma } from "@/lib/prisma";
import { requireAdminApi } from "@/lib/auth";
import { categoryDeleteSchema, categorySchema } from "@/lib/validation";
import { categorySlugFromName } from "@/lib/categories";

function cleanPublicId(value: string | null | undefined): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed ? trimmed : null;
}

export async function PATCH(_request: Request, { params }: { params: { id: string } }) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const body = await _request.json().catch(() => null);
  const parsed = categorySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid category data." }, { status: 400 });
  }

  try {
    const existing = await prisma.category.findUnique({ where: { id: params.id } });
    if (!existing) return NextResponse.json({ error: "Category not found." }, { status: 404 });

    const name = parsed.data.name.trim();
    const nextSlug = categorySlugFromName(name);
    if (!nextSlug) return NextResponse.json({ error: "Category name is invalid." }, { status: 400 });

    const duplicate = await prisma.category.findFirst({
      where: { id: { not: existing.id }, OR: [{ slug: nextSlug }, { name: { equals: name, mode: "insensitive" } }] },
      select: { id: true },
    });
    if (duplicate) return NextResponse.json({ error: "A category with this name already exists." }, { status: 409 });

    const category = await prisma.$transaction(async (tx) => {
      const updated = await tx.category.update({ where: { id: existing.id }, data: { name, slug: nextSlug } });
      if (existing.slug !== nextSlug) {
        await tx.product.updateMany({ where: { category: existing.slug }, data: { category: nextSlug } });
      }
      return updated;
    });

    return NextResponse.json({ category, previousSlug: existing.slug });
  } catch (error) {
    console.error("Failed to update category", error);
    return NextResponse.json({ error: "Could not update the category." }, { status: 500 });
  }
}

export async function DELETE(request: Request, { params }: { params: { id: string } }) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const body = await request.json().catch(() => ({}));
  const parsed = categoryDeleteSchema.safeParse(body ?? {});
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid delete request." }, { status: 400 });
  }

  const mode = parsed.data.mode ?? "MOVE_TO_CATEGORY";
  const moveToCategorySlug = parsed.data.moveToCategorySlug?.trim() || null;

  try {
    const existing = await prisma.category.findUnique({ where: { id: params.id } });
    if (!existing) return NextResponse.json({ error: "Category not found." }, { status: 404 });

    const productCount = await prisma.product.count({ where: { category: existing.slug } });

    if (productCount > 0 && mode === "MOVE_TO_CATEGORY") {
      if (!moveToCategorySlug) {
        return NextResponse.json({ error: "Choose a category to move existing products to." }, { status: 400 });
      }
      if (moveToCategorySlug === existing.slug) {
        return NextResponse.json({ error: "Choose a different category." }, { status: 400 });
      }
      const target = await prisma.category.findUnique({ where: { slug: moveToCategorySlug } });
      if (!target) return NextResponse.json({ error: "Target category not found." }, { status: 400 });

      await prisma.$transaction(async (tx) => {
        await tx.product.updateMany({ where: { category: existing.slug }, data: { category: target.slug } });
        await tx.category.delete({ where: { id: existing.id } });
      });
      return NextResponse.json({ ok: true, mode, movedProducts: productCount, deletedProducts: 0 });
    }

    if (productCount > 0 && mode === "DELETE_PRODUCTS") {
      const products = await prisma.product.findMany({
        where: { category: existing.slug },
        select: { id: true, cloudinaryPublicId: true, variants: { select: { cloudinaryPublicId: true } } },
      });
      const publicIds = Array.from(new Set(products.flatMap((p) => [cleanPublicId(p.cloudinaryPublicId), ...p.variants.map((v) => cleanPublicId(v.cloudinaryPublicId))]).filter((v): v is string => Boolean(v))));

      await prisma.$transaction(async (tx) => {
        await tx.product.deleteMany({ where: { category: existing.slug } });
        await tx.category.delete({ where: { id: existing.id } });
      });

      // best-effort cloudinary cleanup
      if (publicIds.length > 0) {
        try {
          const { v2: cloudinary } = await import("cloudinary");
          const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
          const apiKey = process.env.CLOUDINARY_API_KEY;
          const apiSecret = process.env.CLOUDINARY_API_SECRET;
          if (cloudName && apiKey && apiSecret) {
            cloudinary.config({ cloud_name: cloudName, api_key: apiKey, api_secret: apiSecret, secure: true });
            await Promise.allSettled(publicIds.map((publicId) => cloudinary.uploader.destroy(publicId, { invalidate: true, resource_type: "image" })));
          }
        } catch (cleanupError) {
          console.warn("Category delete image cleanup failed", cleanupError);
        }
      }

      return NextResponse.json({ ok: true, mode, movedProducts: 0, deletedProducts: productCount });
    }

    await prisma.category.delete({ where: { id: existing.id } });
    return NextResponse.json({ ok: true, mode: "EMPTY", movedProducts: 0, deletedProducts: 0 });
  } catch (error) {
    console.error("Failed to delete category", error);
    return NextResponse.json({ error: "Could not delete the category." }, { status: 500 });
  }
}
