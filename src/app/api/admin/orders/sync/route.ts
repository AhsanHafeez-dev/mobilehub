import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { isGoogleSheetsConfigured } from "@/lib/googleSheets";
import { syncUnsyncedOrders } from "@/lib/syncOrders";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(_request: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  if (!isGoogleSheetsConfigured()) {
    return NextResponse.json(
      {
        error:
          "Google Sheets is not configured. Add GOOGLE_SERVICE_ACCOUNT_EMAIL, GOOGLE_PRIVATE_KEY and GOOGLE_SHEET_ID to enable syncing.",
      },
      { status: 400 },
    );
  }

  try {
    const result = await syncUnsyncedOrders();
    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    console.error("Failed to sync unsynced orders", error);
    return NextResponse.json(
      { error: "Could not sync orders to Google Sheets right now." },
      { status: 500 },
    );
  }
}
