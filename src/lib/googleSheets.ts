import { google } from "googleapis";
import { formatDate } from "@/lib/utils";
import type { OrderItem, PaymentMethod } from "@/types";

type SheetOrder = {
  orderNumber: string;
  createdAt: string | Date;
  customerName: string;
  phone: string;
  city: string;
  address: string;
  items: OrderItem[] | unknown;
  totalAmount: number;
  paymentMethod: string;
  transactionId: string | null;
  status: string;
};

/** Values still holding the template text from `.env.example`. */
const PLACEHOLDER_PATTERN = /your-|placeholder|example\.com|xxxx/i;

function normalizedPrivateKey(): string {
  // Vercel env vars often store newlines as a literal "\n" sequence.
  return (process.env.GOOGLE_PRIVATE_KEY ?? "").replace(/\\n/g, "\n");
}

export function isGoogleSheetsConfigured(): boolean {
  const email = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL ?? "";
  const sheetId = process.env.GOOGLE_SHEET_ID ?? "";
  const key = normalizedPrivateKey();

  return Boolean(
    email &&
      !PLACEHOLDER_PATTERN.test(email) &&
      sheetId &&
      !PLACEHOLDER_PATTERN.test(sheetId) &&
      key.includes("BEGIN PRIVATE KEY") &&
      key.includes("END PRIVATE KEY") &&
      key.length > 400,
  );
}

function getSheetsClient() {
  if (!isGoogleSheetsConfigured()) {
    throw new Error("Google Sheets credentials are not configured.");
  }

  const auth = new google.auth.JWT({
    email: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
    key: normalizedPrivateKey(),
    scopes: ["https://www.googleapis.com/auth/spreadsheets"],
  });

  return google.sheets({ version: "v4", auth });
}

function itemsToText(value: SheetOrder["items"]): string {
  if (!Array.isArray(value)) return "";

  return value
    .map((item) => {
      if (typeof item !== "object" || item === null) return "";
      const record = item as Partial<OrderItem>;
      return `${record.name ?? "Item"} x ${record.quantity ?? 1}`;
    })
    .filter(Boolean)
    .join(", ");
}

export async function appendOrderToSheet(order: SheetOrder): Promise<void> {
  const sheets = getSheetsClient();

  const row = [
    order.orderNumber,
    formatDate(order.createdAt),
    order.customerName,
    order.phone,
    order.city,
    order.address,
    itemsToText(order.items),
    String(order.totalAmount),
    order.paymentMethod as PaymentMethod,
    order.transactionId ?? "",
    order.status,
  ];

  await sheets.spreadsheets.values.append({
    spreadsheetId: process.env.GOOGLE_SHEET_ID,
    range: process.env.GOOGLE_SHEET_RANGE || "Orders!A:K",
    valueInputOption: "USER_ENTERED",
    insertDataOption: "INSERT_ROWS",
    requestBody: { values: [row] },
  });
}
