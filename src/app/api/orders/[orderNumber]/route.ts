import { NextRequest, NextResponse } from "next/server";
import { parseOrderItems } from "@/lib/orders";
import { prisma } from "@/lib/prisma";
import type { OrderStatus, PaymentMethod } from "@/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = { params: { orderNumber: string } };

export async function GET(_request: NextRequest, context: RouteContext) {
  const { orderNumber } = context.params;

  try {
    const order = await prisma.order.findUnique({
      where: { orderNumber },
    });

    if (!order) {
      return NextResponse.json(
        { error: "Order not found." },
        { status: 404 },
      );
    }

    return NextResponse.json({
      order: {
        id: order.id,
        orderNumber: order.orderNumber,
        customerName: order.customerName,
        phone: order.phone,
        city: order.city,
        address: order.address,
        notes: order.notes,
        items: parseOrderItems(order.items),
        totalAmount: order.totalAmount,
        paymentMethod: order.paymentMethod as PaymentMethod,
        transactionId: order.transactionId,
        paymentProofUrl: order.paymentProofUrl,
        status: order.status as OrderStatus,
        syncedToSheet: order.syncedToSheet,
        createdAt: order.createdAt.toISOString(),
        updatedAt: order.updatedAt.toISOString(),
      },
    });
  } catch (error) {
    console.error(`Failed to load order ${orderNumber}`, error);
    return NextResponse.json(
      { error: "Could not load the order right now." },
      { status: 500 },
    );
  }
}
