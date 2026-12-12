import { randomBytes } from "node:crypto";
import { Prisma } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { deleteCloudinaryImage } from "@/lib/cloudinary";
import { prisma } from "@/lib/prisma";
import { slugify } from "@/lib/utils";
import { productUpdateSchema } from "@/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_SLUG_ATTEMPTS = 5;

function randomSlugSuffix(): string {
  return randomBytes(3).toString("hex").slice(0, 4);
}

async function buildUniqueSlug(
  name: string,
  excludeId: string,
): Promise<string> {
  const base = slugify(name) || "product";
  let candidate = base;

  for (let attempt = 0; attempt < MAX_SLUG_ATTEMPTS; attempt += 1) {
    const existing = await prisma.product.findFirst({
      where: { slug: candidate, NOT: { id: excludeId } },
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

function isRecordNotFoundError(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2025"
  );
}

type RouteContext = { params: { id: string } };

export async function PATCH(request: NextRequest, context: RouteContext) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const { id } = context.params;

  let payload: unknown;

  try {
    payload = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON body." },
      { status: 400 },
    );
  }

  const parsed = productUpdateSchema.safeParse(payload);

  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Please check the product details and try again.",
        details: parsed.error.flatten(),
      },
      { status: 400 },
    );
  }

  try {
    const existing = await prisma.product.findUnique({
      where: { id },
      select: { id: true, name: true },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Product not found." },
        { status: 404 },
      );
    }

    const newName =
      typeof parsed.data.name === "string" ? parsed.data.name : null;
    const needsNewSlug = newName !== null && newName !== existing.name;
    const { variants, ...productData } = parsed.data;

    for (let attempt = 0; attempt < MAX_SLUG_ATTEMPTS; attempt += 1) {
      const slug =
        needsNewSlug && newName
          ? await buildUniqueSlug(newName, id)
          : undefined;

      try {
        const product = await prisma.$transaction(async (tx) => {
          await tx.product.update({
            where: { id },
            data: {
              ...productData,
              ...(slug ? { slug } : {}),
            },
          });

          if (variants) {
            const keptIds = variants
              .map((v) => v.id)
              .filter((v): v is string => typeof v === "string" && v.length > 0);

            await tx.productVariant.deleteMany({
              where: {
                productId: id,
                ...(keptIds.length > 0 ? { id: { notIn: keptIds } } : {}),
              },
            });

            for (const [index, variant] of variants.entries()) {
              const data = {
                color: variant.color ?? null,
                size: variant.size ?? null,
                imageUrl: variant.imageUrl ?? null,
                cloudinaryPublicId: variant.cloudinaryPublicId ?? null,
                inStock: variant.inStock ?? true,
                price: variant.price ?? null,
                sortOrder: variant.sortOrder ?? index,
              };

              if (variant.id) {
                const updated = await tx.productVariant.updateMany({
                  where: { id: variant.id, productId: id },
                  data,
                });
                if (updated.count === 0) {
                  await tx.productVariant.create({
                    data: { ...data, productId: id },
                  });
                }
              } else {
                await tx.productVariant.create({
                  data: { ...data, productId: id },
                });
              }
            }
          }

          return tx.product.findUnique({
            where: { id },
            include: {
              variants: { orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] },
            },
          });
        });

        return NextResponse.json({ product });
      } catch (error) {
        if (
          isUniqueConstraintError(error) &&
          attempt < MAX_SLUG_ATTEMPTS - 1
        ) {
          continue;
        }

        if (isUniqueConstraintError(error)) {
          return NextResponse.json(
            { error: "Could not generate a unique slug. Please try again." },
            { status: 409 },
          );
        }

        if (isRecordNotFoundError(error)) {
          return NextResponse.json(
            { error: "Product not found." },
            { status: 404 },
          );
        }

        throw error;
      }
    }

    return NextResponse.json(
      { error: "Could not update the product. Please try again." },
      { status: 500 },
    );
  } catch (error) {
    console.error(`Failed to update product ${id}`, error);
    return NextResponse.json(
      { error: "Could not update the product. Please try again." },
      { status: 500 },
    );
  }
}

export async function DELETE(_request: NextRequest, context: RouteContext) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const { id } = context.params;

  try {
    const existing = await prisma.product.findUnique({
      where: { id },
      select: {
        id: true,
        cloudinaryPublicId: true,
        variants: { select: { cloudinaryPublicId: true } },
      },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Product not found." },
        { status: 404 },
      );
    }

    await prisma.product.delete({ where: { id } });

    // Best effort: a missing/failed Cloudinary delete must not fail the request.
    const publicIds = [existing.cloudinaryPublicId, ...existing.variants.map((v) => v.cloudinaryPublicId)];
    for (const publicId of publicIds) {
      try {
        await deleteCloudinaryImage(publicId);
      } catch (error) {
        console.error(
          `Cloudinary cleanup failed for product ${id}`,
          error,
        );
      }
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    if (isRecordNotFoundError(error)) {
      return NextResponse.json(
        { error: "Product not found." },
        { status: 404 },
      );
    }

    console.error(`Failed to delete product ${id}`, error);
    return NextResponse.json(
      { error: "Could not delete the product. Please try again." },
      { status: 500 },
    );
  }
}
