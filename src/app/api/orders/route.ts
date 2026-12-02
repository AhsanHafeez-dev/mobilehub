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
    // Merge duplicate cart lines so the same product cannot be ordered twice
    // under different line items.
    const quantityByProduct = new Map<string, number>();

    for (const item of items) {
      quantityByProduct.set(
        item.productId,
        (quantityByProduct.get(item.productId) ?? 0) + item.quantity,
      );
    }

    const productIds = Array.from(quantityByProduct.keys());

    if (productIds.length === 0) {
      return NextResponse.json(
        { error: "Your cart is empty." },
        { status: 400 },
      );
    }

    const products = await prisma.product.findMany({
      where: { id: { in: productIds } },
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

    const outOfStock = products.filter((product) => !product.inStock);

    if (outOfStock.length > 0) {
      const names = outOfStock.map((product) => product.name).join(", ");
      return NextResponse.json(
        {
          error:
            outOfStock.length === 1
              ? `${names} is out of stock. Please remove it from your cart.`
              : `${names} are out of stock. Please remove them from your cart.`,
        },
        { status: 400 },
      );
    }

    // Prices and names always come from the database, never from the client.
    const orderItems: OrderItem[] = [];
    let totalAmount = 0;

    for (const [productId, quantity] of quantityByProduct) {
      const product = productsById.get(productId);
      if (!product) continue;

      orderItems.push({
        productId: product.id,
        name: product.name,
        price: product.price,
        quantity,
        imageUrl: product.imageUrl,
      });

      totalAmount += product.price * quantity;
    }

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
