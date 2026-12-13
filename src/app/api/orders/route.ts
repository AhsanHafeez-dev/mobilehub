import { Prisma, type Order } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { generateOrderNumber } from "@/lib/orders";
import { prisma } from "@/lib/prisma";
import { syncOrderToSheet } from "@/lib/syncOrders";
import { normalizePhone } from "@/lib/utils";
import { checkoutItemsSchema, checkoutSchema } from "@/lib/validation";
import type { OrderItem } from "@/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const checkoutRequestSchema = checkoutSchema.extend({
  items: checkoutItemsSchema,
});

const MAX_ORDER_NUMBER_ATTEMPTS = 5;

function isUniqueConstraintError(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2002"
  );
}

export async function POST(request: NextRequest) {
  let payload: unknown;

  try {
    payload = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON body." },
      { status: 400 },
    );
  }

  const parsed = checkoutRequestSchema.safeParse(payload);

  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return NextResponse.json(
      {
        error: firstIssue?.message ?? "Please check your checkout details.",
        details: parsed.error.flatten(),
      },
      { status: 400 },
    );
  }

  const {
    customerName,
    phone,
    city,
    address,
    notes,
    paymentMethod,
    transactionId,
    paymentProofUrl,
    items,
  } = parsed.data;

  try {
    // Merge duplicate cart lines so the same product+variant cannot be ordered twice.
    const quantityByLine = new Map<string, { productId: string; variantId: string | null; quantity: number }>();

    for (const item of items) {
      const variantId = typeof item.variantId === "string" && item.variantId.trim() ? item.variantId.trim() : null;
      const key = `${item.productId}::${variantId ?? ""}`;
      const existing = quantityByLine.get(key);
      if (existing) {
        existing.quantity += item.quantity;
      } else {
        quantityByLine.set(key, { productId: item.productId, variantId, quantity: item.quantity });
      }
    }

    const productIds = Array.from(new Set(Array.from(quantityByLine.values()).map((l) => l.productId)));

    if (productIds.length === 0) {
      return NextResponse.json(
        { error: "Your cart is empty." },
        { status: 400 },
      );
    }

    const products = await prisma.product.findMany({
      where: { id: { in: productIds } },
      include: {
        variants: { orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] },
      },
    });

    const productsById = new Map(
      products.map((product) => [product.id, product] as const),
    );

    const missing = productIds.filter((id) => !productsById.has(id));

    if (missing.length > 0) {
      return NextResponse.json(
        {
          error:
            "Some items in your cart are no longer available. Please refresh your cart and try again.",
        },
        { status: 400 },
      );
    }

    // Validate variants and stock per line.
    for (const line of quantityByLine.values()) {
      const product = productsById.get(line.productId);
      if (!product) continue;

      const variants = (product as any).variants as Array<any> | undefined;
      const hasVariants = Array.isArray(variants) && variants.length > 0;

      if (hasVariants) {
        if (!line.variantId) {
          return NextResponse.json(
            { error: `Please select an option for ${product.name}.` },
            { status: 400 },
          );
        }
        const variant = variants.find((v) => v.id === line.variantId);
        if (!variant) {
          return NextResponse.json(
            { error: `A selected option for ${product.name} is no longer available. Please refresh your cart.` },
            { status: 400 },
          );
        }
        if (!variant.inStock) {
          const label = [variant.color, variant.size].filter(Boolean).join(" / ");
          return NextResponse.json(
            { error: `${product.name}${label ? ` (${label})` : ""} is out of stock. Please remove it from your cart.` },
            { status: 400 },
          );
        }
      } else {
        if (line.variantId) {
          return NextResponse.json(
            { error: `A selected option for ${product.name} is invalid. Please refresh your cart.` },
            { status: 400 },
          );
        }
        if (!product.inStock) {
          return NextResponse.json(
            { error: `${product.name} is out of stock. Please remove it from your cart.` },
            { status: 400 },
          );
        }
      }
    }

    // Prices and names always come from the database, never from the client.
    const orderItems: OrderItem[] = [];
    let totalAmount = 0;

    for (const line of quantityByLine.values()) {
      const product = productsById.get(line.productId) as any;
      if (!product) continue;

      const variants = (product.variants as Array<any> | undefined) ?? [];
      const variant = line.variantId ? variants.find((v) => v.id === line.variantId) : null;
      const baseUnitPrice = variant?.price ?? product.price;
      const discountPct = typeof product.discountPercent === "number" ? product.discountPercent : 0;
      const unitPrice = discountPct > 0 ? Math.round(baseUnitPrice * (1 - discountPct / 100) * 100) / 100 : baseUnitPrice;
      const imageUrl = variant?.imageUrl || product.imageUrl;
      const nameSuffix = [variant?.color, variant?.size].filter(Boolean).join(" / ");
      const name = nameSuffix ? `${product.name} (${nameSuffix})` : product.name;

      orderItems.push({
        productId: product.id,
        name,
        price: unitPrice,
        quantity: line.quantity,
        imageUrl,
        variantId: variant?.id ?? null,
        color: variant?.color ?? null,
        size: variant?.size ?? null,
      });

      totalAmount += unitPrice * line.quantity;
    }

    // Add delivery charge: 300 PKR for cities other than Karachi
    const deliveryCity = (city || "").trim().toLowerCase();
    const deliveryCharge = deliveryCity !== "karachi" ? 300 : 0;
    totalAmount = totalAmount + deliveryCharge;
    totalAmount = Math.round(totalAmount * 100) / 100;

    let order: Order | null = null;

    for (
      let attempt = 0;
      attempt < MAX_ORDER_NUMBER_ATTEMPTS;
      attempt += 1
    ) {
      try {
        order = await prisma.order.create({
          data: {
            orderNumber: generateOrderNumber(),
            customerName,
            phone: normalizePhone(phone),
            city,
            address,
            notes: notes ?? null,
            items: orderItems as unknown as Prisma.InputJsonValue,
            totalAmount,
            paymentMethod,
            transactionId: transactionId ?? null,
            paymentProofUrl: paymentProofUrl ?? null,
            status: "PENDING",
            syncedToSheet: false,
          },
        });

        break;
      } catch (error) {
        if (
          isUniqueConstraintError(error) &&
          attempt < MAX_ORDER_NUMBER_ATTEMPTS - 1
        ) {
          continue;
        }
        throw error;
      }
    }

    if (!order) {
      throw new Error("Could not allocate a unique order number.");
    }

    // Best effort: a Sheets outage must never fail a paid checkout.
    try {
      await syncOrderToSheet(order);
    } catch (error) {
      console.error(
        `Order ${order.orderNumber} saved but Google Sheets sync failed`,
        error,
      );
    }

    return NextResponse.json(
      { orderNumber: order.orderNumber },
      { status: 201 },
    );
  } catch (error) {
    console.error("Failed to place order", error);
    return NextResponse.json(
      { error: "We could not place your order. Please try again." },
      { status: 500 },
    );
  }
}
