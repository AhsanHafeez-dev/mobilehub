import { randomBytes } from "node:crypto";
import { Prisma } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { slugify } from "@/lib/utils";
import { productSchema } from "@/lib/validation";
import { canonicalCategorySlug } from "@/lib/categories";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_SLUG_ATTEMPTS = 5;

function randomSlugSuffix(): string {
  return randomBytes(3).toString("hex").slice(0, 4);
}

async function buildUniqueSlug(name: string): Promise<string> {
  const base = slugify(name) || "product";
  let candidate = base;

  for (let attempt = 0; attempt < MAX_SLUG_ATTEMPTS; attempt += 1) {
    const existing = await prisma.product.findUnique({
      where: { slug: candidate },
      select: { id: true },
    });

    if (!existing) return candidate;

    candidate = `${base}-${randomSlugSuffix()}`;
  }

  return `${base}-${randomSlugSuffix()}-${Date.now().toString(36)}`;
}

function isUniqueConstraintError(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2002"
  );
}

export async function POST(request: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  let payload: unknown;

  try {
    payload = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON body." },
      { status: 400 },
    );
  }

  const parsed = productSchema.safeParse(payload);

  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Please check the product details and try again.",
        details: parsed.error.flatten(),
      },
      { status: 400 },
    );
  }

  const data = parsed.data;

  try {
    for (let attempt = 0; attempt < MAX_SLUG_ATTEMPTS; attempt += 1) {
      const slug = await buildUniqueSlug(data.name);

      try {
        const product = await prisma.product.create({
          data: {
            name: data.name,
            slug,
            description: data.description,
            price: data.price,
            category: canonicalCategorySlug(data.category) || data.category,
            imageUrl: data.imageUrl,
            cloudinaryPublicId: data.cloudinaryPublicId ?? null,
            inStock: data.inStock,
            discountPercent: data.discountPercent ?? null,
            variants: {
              create: data.variants.map((variant, index) => ({
                color: variant.color ?? null,
                size: variant.size ?? null,
                imageUrl: variant.imageUrl ?? null,
                cloudinaryPublicId: variant.cloudinaryPublicId ?? null,
                inStock: variant.inStock ?? true,
                price: variant.price ?? null,
                sortOrder: variant.sortOrder ?? index,
              })),
            },
          },
          include: {
            variants: { orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] },
          },
        });

        return NextResponse.json({ product }, { status: 201 });
      } catch (error) {
        if (isUniqueConstraintError(error)) {
          if (attempt < MAX_SLUG_ATTEMPTS - 1) {
            continue;
          }

          return NextResponse.json(
            { error: "Could not generate a unique slug. Please try again." },
            { status: 409 },
          );
        }

        throw error;
      }
    }

    return NextResponse.json(
      { error: "Could not generate a unique slug. Please try again." },
      { status: 409 },
    );
  } catch (error) {
    console.error("Failed to create product", error);
    return NextResponse.json(
      { error: "Could not create the product. Please try again." },
      { status: 500 },
    );
  }
}
