import { CATEGORY_LABELS, Category } from "@/types";

export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}

export function formatPKR(amount: number): string {
  return new Intl.NumberFormat("en-PK", {
    style: "currency",
    currency: "PKR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 80);
}

export function categoryLabel(category: string): string {
  return CATEGORY_LABELS[category as Category] ?? category.replaceAll("_", " ");
}

export function normalizePhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("0092")) return `0${digits.slice(4)}`;
  if (digits.startsWith("92")) return `0${digits.slice(2)}`;
  return digits;
}

export function formatDate(value: string | Date): string {
  return new Intl.DateTimeFormat("en-PK", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Karachi",
  }).format(new Date(value));
}

export function truncate(value: string, maxLength: number): string {
  if (value.length <= maxLength) return value;
  return `${value.slice(0, maxLength - 1)}…`;
}


export function discountedPrice(price: number, discountPercent?: number | null): number {
  const pct = typeof discountPercent === "number" ? discountPercent : 0;
  if (!Number.isFinite(price) || price <= 0) return 0;
  if (!Number.isFinite(pct) || pct <= 0) return Math.round(price * 100) / 100;
  const clamped = Math.min(95, Math.max(0, Math.trunc(pct)));
  return Math.round(price * (1 - clamped / 100) * 100) / 100;
}

export function hasDiscount(discountPercent?: number | null): discountPercent is number {
  return typeof discountPercent === "number" && discountPercent > 0;
}
