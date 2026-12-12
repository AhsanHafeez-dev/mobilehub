import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";
import { getCategoryRecords } from "@/lib/categories";

export async function GET() {
  const categories = await getCategoryRecords();
  return NextResponse.json({ categories });
}
