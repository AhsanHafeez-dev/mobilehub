import { prisma } from "@/lib/prisma";
import { CATEGORIES, CATEGORY_LABELS, type CategoryRecord } from "@/types";
import { slugify } from "@/lib/utils";

export const DEFAULT_CATEGORIES: CategoryRecord[] = CATEGORIES.map((slug, index) => ({
  id: `default-${slug.toLowerCase()}`,
  name: CATEGORY_LABELS[slug],
  slug,
  sortOrder: (index + 1) * 10,
}));

export function normalizeCategorySlug(value: string): string {
  const raw = value.trim();
  if (!raw) return "";
  // preserve legacy enum-like slugs if passed
  if (/^[A-Z0-9_]+$/.test(raw)) return raw;
  return slugify(raw).replace(/-/g, "-").toUpperCase().replace(/[^A-Z0-9_]/g, "_") || slugify(raw);
}

export function categorySlugFromName(name: string): string {
  const base = slugify(name).replace(/-/g, "_");
  const normalized = base.toUpperCase().replace(/[^A-Z0-9_]/g, "_").replace(/_+/g, "_").replace(/^_|_$/g, "");
  return normalized.slice(0, 60);
}

// Normalizes any stored/selected category value to the canonical slug format used by products.
// Important: legacy/default categories use UPPERCASE_UNDERSCORE slugs (e.g. SMARTPHONES),
// while slugify() returns lowercase-hyphen. We normalize to the same format as categorySlugFromName().
export function canonicalCategorySlug(value: string): string {
  const raw = value.trim();
  if (!raw) return "";
  // Already a canonical slug (legacy enum style)
  if (/^[A-Z0-9_]+$/.test(raw)) return raw;
  // Convert names/slugs like "smartphones" or "smart-phones" to "SMARTPHONES"
  const normalized = raw
    .replace(/-/g, "_")
    .toUpperCase()
    .replace(/[^A-Z0-9_]/g, "_")
    .replace(/_+/g, "_")
    .replace(/^_|_$/g, "");
  return normalized.slice(0, 60);
}

export async function ensureDefaultCategories() {
  try {
    const count = await prisma.category.count();
    if (count > 0) return;
    await prisma.category.createMany({
      data: DEFAULT_CATEGORIES.map((c) => ({ name: c.name, slug: c.slug, sortOrder: c.sortOrder ?? 0 })),
      skipDuplicates: true,
    });
  } catch {
    // ignore (e.g. migration not applied yet) - callers can fall back
  }
}

export async function getCategoryRecords(): Promise<CategoryRecord[]> {
  try {
    await ensureDefaultCategories();
    const rows = await prisma.category.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }] });
    if (rows.length === 0) return DEFAULT_CATEGORIES;
    return rows.map((r) => ({
      id: r.id,
      name: r.name,
      slug: canonicalCategorySlug(r.slug) || r.slug,
      sortOrder: r.sortOrder,
      createdAt: r.createdAt.toISOString(),
      updatedAt: r.updatedAt.toISOString(),
    }));
  } catch {
    return DEFAULT_CATEGORIES;
  }
}

export function categoryLabelFromRecords(slug: string, categories: CategoryRecord[]): string {
  const found = categories.find((c) => c.slug === slug);
  if (found) return found.name;
  return slug.replaceAll("_", " ");
}
