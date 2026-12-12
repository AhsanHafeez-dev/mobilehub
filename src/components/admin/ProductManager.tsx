"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  PackagePlus,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { CATEGORIES, CATEGORY_LABELS, type CategoryRecord, type Product } from "@/types";
import { categoryLabel, cn, formatPKR, slugify } from "@/lib/utils";
import { optimizedImageUrl } from "@/lib/image";
import { ImageDropzone } from "@/components/admin/ImageDropzone";
import { StockBadge } from "@/components/admin/StatusBadge";

const FIELD_CLASS =
  "w-full rounded-xl border border-hairline bg-navy-900 px-3 text-sm text-black placeholder:text-muted/70 outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/20";
const INPUT_CLASS = `${FIELD_CLASS} h-11`;

type VariantForm = {
  key: string;
  id?: string;
  color: string;
  size: string;
  price: string;
  inStock: boolean;
  file: File | null;
  existingImageUrl: string;
  existingPublicId: string | null;
};

type FormState = {
  name: string;
  description: string;
  price: string;
  discountPercent: string;
  category: string;
  inStock: boolean;
  file: File | null;
  existingImageUrl: string;
  existingPublicId: string | null;
  variants: VariantForm[];
};

type Banner = {
  type: "success" | "error";
  message: string;
};

type ApiRecord = Record<string, unknown>;

function makeVariantKey(): string {
  return `v_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function createEmptyVariant(): VariantForm {
  return {
    key: makeVariantKey(),
    color: "",
    size: "",
    price: "",
    inStock: true,
    file: null,
    existingImageUrl: "",
    existingPublicId: null,
  };
}

function createEmptyForm(defaultCategory: string = CATEGORIES[0]): FormState {
  return {
    name: "",
    description: "",
    price: "",
    discountPercent: "",
    category: defaultCategory,
    inStock: true,
    file: null,
    existingImageUrl: "",
    existingPublicId: null,
    variants: [],
  };
}

function formFromProduct(product: Product): FormState {
  return {
    name: product.name,
    description: product.description,
    price: String(product.price),
    discountPercent:
      product.discountPercent !== null && product.discountPercent !== undefined
        ? String(product.discountPercent)
        : "",
    category: product.category || CATEGORIES[0],
    inStock: product.inStock,
    file: null,
    existingImageUrl: product.imageUrl,
    existingPublicId: product.cloudinaryPublicId,
    variants: (product.variants ?? []).map((variant) => ({
      key: variant.id || makeVariantKey(),
      id: variant.id,
      color: variant.color ?? "",
      size: variant.size ?? "",
      price: variant.price !== null && variant.price !== undefined ? String(variant.price) : "",
      inStock: variant.inStock,
      file: null,
      existingImageUrl: variant.imageUrl ?? "",
      existingPublicId: variant.cloudinaryPublicId ?? null,
    })),
  };
}

async function readJson(response: Response): Promise<ApiRecord> {
  try {
    const data: unknown = await response.json();
    return typeof data === "object" && data !== null ? (data as ApiRecord) : {};
  } catch {
    return {};
  }
}

function errorMessage(data: ApiRecord, fallback: string): string {
  if (typeof data.error === "string" && data.error.trim()) return data.error;
  if (typeof data.message === "string" && data.message.trim()) return data.message;
  return fallback;
}

function asNumber(value: unknown, fallback: number): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function toProduct(value: unknown, fallback: Product): Product {
  if (!value || typeof value !== "object") return fallback;
  const record = value as ApiRecord;

  if (typeof record.id !== "string" || typeof record.name !== "string") {
    return fallback;
  }

  const variants = Array.isArray(record.variants)
    ? record.variants.flatMap((item) => {
        if (!item || typeof item !== "object") return [];
        const v = item as ApiRecord;
        if (typeof v.id !== "string") return [];
        return [{
          id: v.id,
          productId: typeof v.productId === "string" ? v.productId : record.id as string,
          color: typeof v.color === "string" ? v.color : null,
          size: typeof v.size === "string" ? v.size : null,
          imageUrl: typeof v.imageUrl === "string" ? v.imageUrl : null,
          cloudinaryPublicId: typeof v.cloudinaryPublicId === "string" ? v.cloudinaryPublicId : null,
          inStock: typeof v.inStock === "boolean" ? v.inStock : true,
          price: typeof v.price === "number" && Number.isFinite(v.price) ? v.price : null,
          sortOrder: typeof v.sortOrder === "number" ? v.sortOrder : 0,
        }];
      })
    : (fallback.variants ?? []);

  return {
    id: record.id,
    name: record.name,
    slug: typeof record.slug === "string" ? record.slug : fallback.slug,
    description:
      typeof record.description === "string" ? record.description : fallback.description,
    price: asNumber(record.price, fallback.price),
    category: typeof record.category === "string" ? record.category : fallback.category,
    imageUrl: typeof record.imageUrl === "string" ? record.imageUrl : fallback.imageUrl,
    cloudinaryPublicId:
      typeof record.cloudinaryPublicId === "string" ? record.cloudinaryPublicId : null,
    inStock: typeof record.inStock === "boolean" ? record.inStock : fallback.inStock,
    discountPercent:
      typeof record.discountPercent === "number" && Number.isFinite(record.discountPercent)
        ? record.discountPercent
        : record.discountPercent === null
          ? null
          : (fallback.discountPercent ?? null),
    createdAt:
      typeof record.createdAt === "string" ? record.createdAt : fallback.createdAt,
    updatedAt:
      typeof record.updatedAt === "string" ? record.updatedAt : fallback.updatedAt,
    variants,
  };
}

export function ProductManager({ initialProducts, categories: initialCategories }: { initialProducts: Product[]; categories?: CategoryRecord[] }) {
  const router = useRouter();
  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [search, setSearch] = useState("");
  const [categories, setCategories] = useState<CategoryRecord[]>(
    (initialCategories && initialCategories.length > 0)
      ? initialCategories
      : CATEGORIES.map((slug, i) => ({ id: slug, name: CATEGORY_LABELS[slug], slug, sortOrder: i * 10 }))
  );
  const [category, setCategory] = useState<string>("ALL");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [form, setForm] = useState<FormState>(createEmptyForm);
  const [formError, setFormError] = useState<string | null>(null);
  const [stage, setStage] = useState<"idle" | "uploading" | "saving">("idle");
  const [banner, setBanner] = useState<Banner | null>(null);
  const [stockPendingId, setStockPendingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const [deleting, setDeleting] = useState(false);

  const submitting = stage !== "idle";

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const res = await fetch("/api/categories", { cache: "no-store" });
        const data = await res.json().catch(() => ({}));
        if (!active || !res.ok || !Array.isArray((data as any).categories)) return;
        const next = (data as any).categories as CategoryRecord[];
        if (next.length > 0) {
          setCategories(next);
          setForm((current) => {
            if (next.some((c) => c.slug.toUpperCase() === (current.category || "").toUpperCase())) return current;
            return { ...current, category: next[0].slug };
          });
        }
      } catch {}
    };
    void load();
    return () => { active = false; };
  }, []);

  const filteredProducts = useMemo(() => {
    const query = search.trim().toLowerCase();
    const selected = category.trim().toUpperCase();

    return products.filter((product) => {
      const productCategory = (product.category || "").trim().toUpperCase();
      if (selected !== "ALL" && productCategory !== selected) return false;
      if (!query) return true;
      return (
        product.name.toLowerCase().includes(query) ||
        (categories.find((c)=>c.slug.toUpperCase()===productCategory)?.name || categoryLabel(product.category)).toLowerCase().includes(query)
      );
    });
  }, [products, search, category, categories]);

  useEffect(() => {
    if (!banner) return;
    const timeout = window.setTimeout(() => setBanner(null), 4500);
    return () => window.clearTimeout(timeout);
  }, [banner]);

  useEffect(() => {
    if (!modalOpen && !deleteTarget) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape") return;

      if (deleteTarget && !deleting) {
        setDeleteTarget(null);
        return;
      }

      if (modalOpen && !submitting) {
        setModalOpen(false);
        setEditing(null);
        setForm(createEmptyForm());
        setFormError(null);
      }
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [modalOpen, deleteTarget, deleting, submitting]);

  function openCreate() {
    setEditing(null);
    setForm(createEmptyForm(categories[0]?.slug || CATEGORIES[0]));
    setFormError(null);
    setModalOpen(true);
  }

  function openEdit(product: Product) {
    setEditing(product);
    setForm(formFromProduct(product));
    setFormError(null);
    setModalOpen(true);
  }

  function closeModal() {
    if (submitting) return;
    setModalOpen(false);
    setEditing(null);
    setForm(createEmptyForm(categories[0]?.slug || CATEGORIES[0]));
    setFormError(null);
  }

  function clearFilters() {
    setSearch("");
    setCategory("ALL");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

    setFormError(null);

    const name = form.name.trim();
    const description = form.description.trim();
    const price = Number(form.price);
    const discountRaw = form.discountPercent.trim();
    const discountPercent = discountRaw === "" ? null : Number(discountRaw);

    if (name.length < 2) {
      setFormError("Product name must be at least 2 characters.");
      return;
    }
    if (description.length < 5) {
      setFormError("Description must be at least 5 characters.");
      return;
    }
    if (!Number.isFinite(price) || price <= 0) {
      setFormError("Enter a valid price greater than zero.");
      return;
    }
    if (
      discountPercent !== null &&
      (!Number.isFinite(discountPercent) || !Number.isInteger(discountPercent) || discountPercent < 0 || discountPercent > 95)
    ) {
      setFormError("Discount must be a whole number between 0 and 95.");
      return;
    }
    if (!form.file && !form.existingImageUrl.trim()) {
      setFormError("Please add a product image.");
      return;
    }

    const preparedVariants: Array<{
      id?: string;
      color: string | null;
      size: string | null;
      price: number | null;
      inStock: boolean;
      sortOrder: number;
      imageUrl: string | null;
      cloudinaryPublicId: string | null;
      file: File | null;
    }> = [];

    for (const [index, variant] of form.variants.entries()) {
      const color = variant.color.trim();
      const size = variant.size.trim();
      const variantPriceRaw = variant.price.trim();
      const variantPrice = variantPriceRaw ? Number(variantPriceRaw) : null;

      if (variantPrice !== null && (!Number.isFinite(variantPrice) || variantPrice <= 0)) {
        setFormError(`Variant ${index + 1}: enter a valid price or leave it blank.`);
        return;
      }
      if (!color && !size && !variant.file && !variant.existingImageUrl.trim() && variantPrice === null) {
        setFormError(`Variant ${index + 1}: add a color, size, image, or price (or remove it).`);
        return;
      }

      preparedVariants.push({
        id: variant.id,
        color: color || null,
        size: size || null,
        price: variantPrice,
        inStock: variant.inStock,
        sortOrder: index,
        imageUrl: variant.existingImageUrl.trim() || null,
        cloudinaryPublicId: variant.existingPublicId ?? null,
        file: variant.file,
      });
    }

    setStage(form.file || preparedVariants.some((v) => v.file) ? "uploading" : "saving");

    try {
      const uploadFile = async (file: File): Promise<{ url: string; publicId: string | null }> => {
        const uploadBody = new FormData();
        uploadBody.append("file", file);

        const uploadResponse = await fetch("/api/admin/uploads", {
          method: "POST",
          body: uploadBody,
        });
        const uploadData = await readJson(uploadResponse);

        if (!uploadResponse.ok) {
          throw new Error(
            errorMessage(uploadData, "Image upload failed. Please try again."),
          );
        }

        const uploadedUrl = typeof uploadData.url === "string" ? uploadData.url : "";
        if (!uploadedUrl) {
          throw new Error("The upload service did not return an image URL.");
        }

        return {
          url: uploadedUrl,
          publicId: typeof uploadData.publicId === "string" ? uploadData.publicId : null,
        };
      };

      let imageUrl = form.existingImageUrl.trim();
      let cloudinaryPublicId = form.existingPublicId;

      if (form.file) {
        const uploaded = await uploadFile(form.file);
        imageUrl = uploaded.url;
        cloudinaryPublicId = uploaded.publicId;
        setStage("saving");
      }

      const variantsPayload = [];
      for (const variant of preparedVariants) {
        let variantImageUrl = variant.imageUrl;
        let variantPublicId = variant.cloudinaryPublicId;
        if (variant.file) {
          const uploaded = await uploadFile(variant.file);
          variantImageUrl = uploaded.url;
          variantPublicId = uploaded.publicId;
        }
        variantsPayload.push({
          ...(variant.id ? { id: variant.id } : {}),
          color: variant.color,
          size: variant.size,
          imageUrl: variantImageUrl,
          cloudinaryPublicId: variantPublicId,
          inStock: variant.inStock,
          price: variant.price,
          sortOrder: variant.sortOrder,
        });
      }

      const payload = {
        name,
        description,
        price,
        category: form.category,
        imageUrl,
        cloudinaryPublicId: cloudinaryPublicId ?? null,
        inStock: form.inStock,
        discountPercent,
        variants: variantsPayload,
      };

      const endpoint = editing
        ? `/api/admin/products/${editing.id}`
        : "/api/admin/products";

      const response = await fetch(endpoint, {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await readJson(response);

      if (!response.ok) {
        throw new Error(
          errorMessage(
            data,
            editing ? "Could not save the product." : "Could not create the product.",
          ),
        );
      }

      const fallback: Product = {
        id: editing?.id ?? `temp-${Date.now()}`,
        slug: editing?.slug ?? (slugify(name) || `product-${Date.now()}`),
        name,
        description,
        price,
        category: form.category,
        imageUrl,
        cloudinaryPublicId: cloudinaryPublicId ?? null,
        inStock: form.inStock,
        discountPercent,
        createdAt: editing?.createdAt ?? new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        variants: variantsPayload.map((v, i) => ({
          id: (v as any).id ?? `temp-v-${i}`,
          color: v.color,
          size: v.size,
          imageUrl: v.imageUrl,
          cloudinaryPublicId: v.cloudinaryPublicId,
          inStock: v.inStock,
          price: v.price,
          sortOrder: v.sortOrder,
        })),
      };
      const saved = toProduct(data.product, fallback);

      setProducts((current) =>
        editing
          ? current.map((product) => (product.id === editing.id ? saved : product))
          : [saved, ...current],
      );
      setBanner({
        type: "success",
        message: editing ? "Product updated successfully." : "Product created successfully.",
      });
      setModalOpen(false);
      setEditing(null);
      setForm(createEmptyForm());
      router.refresh();
    } catch (cause) {
      setFormError(
        cause instanceof Error ? cause.message : "Something went wrong. Please try again.",
      );
    } finally {
      setStage("idle");
    }
  }

  async function toggleStock(product: Product) {
    if (stockPendingId) return;

    const nextInStock = !product.inStock;
    setStockPendingId(product.id);
    setBanner(null);
    setProducts((current) =>
      current.map((item) =>
        item.id === product.id ? { ...item, inStock: nextInStock } : item,
      ),
    );

    try {
      const response = await fetch(`/api/admin/products/${product.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ inStock: nextInStock }),
      });
      const data = await readJson(response);

      if (!response.ok) {
        throw new Error(errorMessage(data, "Could not update stock availability."));
      }

      router.refresh();
    } catch (cause) {
      setProducts((current) =>
        current.map((item) =>
          item.id === product.id ? { ...item, inStock: product.inStock } : item,
        ),
      );
      setBanner({
        type: "error",
        message:
          cause instanceof Error ? cause.message : "Could not update stock availability.",
      });
    } finally {
      setStockPendingId(null);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget || deleting) return;

    const target = deleteTarget;
    setDeleting(true);
    setBanner(null);

    try {
      const response = await fetch(`/api/admin/products/${target.id}`, {
        method: "DELETE",
      });
      const data = await readJson(response);

      if (!response.ok) {
        throw new Error(errorMessage(data, "Could not delete this product."));
      }

      setProducts((current) => current.filter((product) => product.id !== target.id));
      setBanner({ type: "success", message: `"${target.name}" was deleted.` });
      setDeleteTarget(null);
      router.refresh();
    } catch (cause) {
      setDeleteTarget(null);
      setBanner({
        type: "error",
        message: cause instanceof Error ? cause.message : "Could not delete this product.",
      });
    } finally {
      setDeleting(false);
    }
  }

  return (
    <>
      <div className="overflow-hidden rounded-2xl border border-hairline bg-navy-800">
        <div className="flex flex-col gap-3 border-b border-hairline px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div>
          <h2 className="font-display text-base font-semibold text-black">Catalog</h2>
          <p className="mt-0.5 text-xs text-muted">
            {products.length === 0
              ? "No products in the catalog yet."
              : `${filteredProducts.length} of ${products.length} products shown`}
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-accent px-4 text-sm font-semibold text-white transition hover:bg-accent-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/50"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add product
        </button>
      </div>

      {banner ? (
        <div className="px-4 pt-4 sm:px-6">
          <div
            role={banner.type === "error" ? "alert" : "status"}
            className={cn(
              "flex items-start gap-2 rounded-xl border px-3 py-2.5 text-xs",
              banner.type === "error"
                ? "border-rose-400/30 bg-rose-500/10 text-rose-200"
                : "border-emerald-400/30 bg-emerald-500/10 text-emerald-200",
            )}
          >
            {banner.type === "error" ? (
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            ) : (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            )}
            <span className="flex-1 leading-relaxed">{banner.message}</span>
            <button
              type="button"
              onClick={() => setBanner(null)}
              aria-label="Dismiss message"
              className="-mr-1 flex h-5 w-5 items-center justify-center rounded opacity-70 transition hover:bg-black/5 hover:opacity-100"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      ) : null}

      <div className="flex flex-col gap-2 border-b border-hairline px-4 py-3 sm:flex-row sm:items-center sm:px-6">
        <div className="relative min-w-0 flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by name or category"
            aria-label="Search products"
            className={`${INPUT_CLASS} pl-10`}
          />
        </div>
        <select
          value={category}
          onChange={(event) => setCategory(event.target.value)}
          aria-label="Filter products by category"
          className={cn(INPUT_CLASS, "sm:w-56 [&>option]:bg-navy-800")}
        >
          <option value="ALL">All categories</option>
          {categories.map((option) => (
            <option key={option.slug} value={option.slug}>
              {option.name}
            </option>
          ))}
        </select>
      </div>

      {filteredProducts.length === 0 ? (
        <div className="flex flex-col items-center gap-3 px-6 py-16 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-xl border border-accent/20 bg-accent/10 text-accent">
            <PackagePlus className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <p className="text-sm font-medium text-black">
              {products.length === 0 ? "No products yet" : "No products match your filters"}
            </p>
            <p className="mt-1 text-xs text-muted">
              {products.length === 0
                ? "Add your first product to start selling."
                : "Try a different search term or category."}
            </p>
          </div>
          {products.length === 0 ? (
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex h-11 items-center gap-2 rounded-xl bg-accent px-4 text-sm font-semibold text-white transition hover:bg-accent-600"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add your first product
            </button>
          ) : (
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex h-11 items-center gap-2 rounded-xl border border-hairline px-4 text-sm font-medium text-muted transition hover:border-accent/40 hover:text-black"
            >
              Clear filters
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-hairline bg-black/[0.03] text-[11px] uppercase tracking-[0.12em] text-muted">
                <tr>
                  <th scope="col" className="px-4 py-3 font-medium sm:px-6">
                    Product
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Category
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Price
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Stock
                  </th>
                  <th scope="col" className="px-4 py-3 text-right font-medium sm:px-6">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {filteredProducts.map((product) => (
                  <tr key={product.id} className="transition-colors hover:bg-black/[0.02]">
                    <td className="px-4 py-3 sm:px-6">
                      <div className="flex items-center gap-3">
                        <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-hairline bg-navy-900">
                          <Image
                            src={optimizedImageUrl(product.imageUrl, { width: 120 })}
                            alt={product.name}
                            fill
                            sizes="48px"
                            className="object-cover"
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="max-w-[220px] truncate font-medium text-black">
                            {product.name}
                          </p>
                          <p className="mt-0.5 max-w-[220px] truncate text-xs text-muted">
                            {product.description}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-xs text-muted">
                      {(categories.find((c)=>c.slug===product.category)?.name || categoryLabel(product.category))}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-sm">
                      {product.discountPercent ? (
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-black">{formatPKR(Math.round(product.price * (1 - product.discountPercent / 100)))}</span>
                          <span className="text-xs text-muted line-through">{formatPKR(product.price)}</span>
                          <span className="rounded-md bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-300">-{product.discountPercent}%</span>
                        </div>
                      ) : (
                        <span className="font-semibold text-black">{formatPKR(product.price)}</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => void toggleStock(product)}
                        disabled={stockPendingId !== null}
                        aria-label={
                          product.inStock
                            ? `Mark ${product.name} out of stock`
                            : `Restock ${product.name}`
                        }
                        title="Click to toggle stock"
                        className="inline-flex min-h-[44px] items-center gap-2 rounded-lg text-left transition hover:opacity-80 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 disabled:cursor-wait disabled:opacity-60"
                      >
                        <StockBadge inStock={product.inStock} />
                        {stockPendingId === product.id ? (
                          <Loader2
                            className="h-3.5 w-3.5 animate-spin text-muted"
                            aria-hidden="true"
                          />
                        ) : (
                          <RefreshCw className="h-3.5 w-3.5 text-muted" aria-hidden="true" />
                        )}
                      </button>
                    </td>
                    <td className="px-4 py-3 sm:px-6">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => openEdit(product)}
                          aria-label={`Edit ${product.name}`}
                          title="Edit product"
                          className="flex h-11 w-11 items-center justify-center rounded-xl text-muted transition hover:bg-black/5 hover:text-black focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
                        >
                          <Pencil className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(product)}
                          aria-label={`Delete ${product.name}`}
                          title="Delete product"
                          className="flex h-11 w-11 items-center justify-center rounded-xl text-muted transition hover:bg-rose-500/10 hover:text-rose-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-400/40"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ul className="divide-y divide-hairline md:hidden">
            {filteredProducts.map((product) => (
              <li key={product.id} className="p-4">
                <div className="flex gap-3">
                  <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-hairline bg-navy-900">
                    <Image
                      src={optimizedImageUrl(product.imageUrl, { width: 160 })}
                      alt={product.name}
                      fill
                      sizes="64px"
                      className="object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate font-medium text-black">{product.name}</p>
                        <p className="mt-0.5 text-xs text-muted">
                          {(categories.find((c)=>c.slug.toUpperCase()===(product.category||"").toUpperCase())?.name || categoryLabel(product.category))}
                        </p>
                      </div>
                      <p className="shrink-0 text-sm font-semibold text-black">
                        {formatPKR(product.price)}
                      </p>
                    </div>
                    <div className="mt-2.5">
                      <button
                        type="button"
                        onClick={() => void toggleStock(product)}
                        disabled={stockPendingId !== null}
                        className="inline-flex min-h-[44px] items-center gap-2 rounded-lg text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 disabled:cursor-wait disabled:opacity-60"
                      >
                        <StockBadge inStock={product.inStock} />
                        {stockPendingId === product.id ? (
                          <Loader2
                            className="h-3.5 w-3.5 animate-spin text-muted"
                            aria-hidden="true"
                          />
                        ) : (
                          <RefreshCw className="h-3.5 w-3.5 text-muted" aria-hidden="true" />
                        )}
                      </button>
                    </div>
                    <div className="mt-2 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openEdit(product)}
                        className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl border border-hairline text-sm font-medium text-muted transition hover:border-accent/40 hover:text-black"
                      >
                        <Pencil className="h-4 w-4" aria-hidden="true" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(product)}
                        aria-label={`Delete ${product.name}`}
                        className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-hairline text-muted transition hover:border-rose-400/40 hover:bg-rose-500/10 hover:text-rose-300"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
      </div>

      {modalOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="product-modal-title"
        >
          <button
            type="button"
            aria-label="Close product form"
            onClick={closeModal}
            className="absolute inset-0 cursor-default bg-black/40 backdrop-blur-sm"
          />
          <div className="relative z-10 flex max-h-[92vh] w-full max-w-2xl animate-modal-in flex-col overflow-hidden rounded-t-2xl border border-hairline bg-navy-800 shadow-card sm:rounded-2xl">
            <div className="flex items-start justify-between gap-3 border-b border-hairline px-4 py-4 sm:px-6">
              <div>
                <h2
                  id="product-modal-title"
                  className="font-display text-lg font-semibold text-black"
                >
                  {editing ? "Edit product" : "New product"}
                </h2>
                <p className="mt-0.5 text-xs text-muted">
                  {editing
                    ? "Update the details and save your changes."
                    : "Fill in the details to add a product to your store."}
                </p>
              </div>
              <button
                type="button"
                onClick={closeModal}
                disabled={submitting}
                aria-label="Close dialog"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-muted transition hover:bg-black/5 hover:text-black focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <form
              onSubmit={handleSubmit}
              noValidate
              className="flex min-h-0 flex-1 flex-col"
            >
              <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-4 sm:px-6">
                {formError ? (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-xl border border-rose-400/30 bg-rose-500/10 px-3 py-2.5 text-xs text-rose-200"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    <span className="leading-relaxed">{formError}</span>
                  </div>
                ) : null}

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="product-name"
                      className="mb-1.5 block text-xs font-medium text-muted"
                    >
                      Product name
                    </label>
                    <input
                      id="product-name"
                      type="text"
                      value={form.name}
                      onChange={(event) =>
                        setForm((current) => ({ ...current, name: event.target.value }))
                      }
                      placeholder="e.g. 65W GaN Fast Charger"
                      className={INPUT_CLASS}
                      disabled={submitting}
                      autoFocus
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="product-price"
                      className="mb-1.5 block text-xs font-medium text-muted"
                    >
                      Price (PKR)
                    </label>
                    <input
                      id="product-price"
                      type="number"
                      inputMode="decimal"
                      min="1"
                      step="1"
                      value={form.price}
                      onChange={(event) =>
                        setForm((current) => ({ ...current, price: event.target.value }))
                      }
                      placeholder="e.g. 4500"
                      className={INPUT_CLASS}
                      disabled={submitting}
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="product-discount"
                      className="mb-1.5 block text-xs font-medium text-muted"
                    >
                      Discount (%)
                    </label>
                    <input
                      id="product-discount"
                      type="number"
                      inputMode="numeric"
                      min="0"
                      max="95"
                      step="1"
                      value={form.discountPercent}
                      onChange={(event) =>
                        setForm((current) => ({ ...current, discountPercent: event.target.value }))
                      }
                      placeholder="e.g. 10 (optional)"
                      className={INPUT_CLASS}
                      disabled={submitting}
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label
                      htmlFor="product-description"
                      className="mb-1.5 block text-xs font-medium text-muted"
                    >
                      Description
                    </label>
                    <textarea
                      id="product-description"
                      rows={4}
                      value={form.description}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          description: event.target.value,
                        }))
                      }
                      placeholder="Describe the product, compatibility and key features."
                      className={`${FIELD_CLASS} min-h-[110px] py-2.5`}
                      disabled={submitting}
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="product-category"
                      className="mb-1.5 block text-xs font-medium text-muted"
                    >
                      Category
                    </label>
                    <select
                      id="product-category"
                      value={form.category}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          category: event.target.value,
                        }))
                      }
                      className={cn(INPUT_CLASS, "[&>option]:bg-navy-800")}
                      disabled={submitting}
                    >
                      {categories.map((option) => (
                        <option key={option.slug} value={option.slug}>
                          {option.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="product-stock"
                      className="mb-1.5 block text-xs font-medium text-muted"
                    >
                      Availability
                    </label>
                    <select
                      id="product-stock"
                      value={form.inStock ? "true" : "false"}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          inStock: event.target.value === "true",
                        }))
                      }
                      className={cn(INPUT_CLASS, "[&>option]:bg-navy-800")}
                      disabled={submitting}
                    >
                      <option value="true">In stock</option>
                      <option value="false">Out of stock</option>
                    </select>
                  </div>
                </div>

                <div>
                  <p className="mb-1.5 text-xs font-medium text-muted">Product image</p>
                  <ImageDropzone
                    value={form.file}
                    previewUrl={form.existingImageUrl || null}
                    disabled={submitting}
                    onSelect={(file) =>
                      setForm((current) =>
                        file
                          ? { ...current, file }
                          : {
                              ...current,
                              file: null,
                              existingImageUrl: "",
                              existingPublicId: null,
                            },
                      )
                    }
                  />
                </div>

                <div className="rounded-2xl border border-hairline bg-navy-900/30 p-4 sm:col-span-2">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <p className="text-sm font-medium text-black">Variants (colour / size)</p>
                      <p className="mt-1 text-xs leading-relaxed text-muted">
                        Optional. Add each colour or size as a variant and give it its own image. Leave price blank to use the base price.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setForm((current) => ({
                          ...current,
                          variants: [...current.variants, createEmptyVariant()],
                        }))
                      }
                      disabled={submitting}
                      className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl border border-accent/30 bg-accent/10 px-3 text-xs font-semibold text-accent transition hover:bg-accent/15 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <Plus className="h-4 w-4" aria-hidden="true" />
                      Add variant
                    </button>
                  </div>

                  {form.variants.length === 0 ? (
                    <p className="mt-4 rounded-xl border border-dashed border-hairline px-3 py-4 text-center text-xs text-muted">
                      No variants yet. Use this for products that come in different colours or sizes.
                    </p>
                  ) : (
                    <div className="mt-4 space-y-3">
                      {form.variants.map((variant, index) => (
                        <div
                          key={variant.key}
                          className="rounded-xl border border-hairline bg-white p-3 sm:p-4"
                        >
                          <div className="flex items-center justify-between gap-3">
                            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted">
                              Variant {index + 1}
                            </p>
                            <button
                              type="button"
                              onClick={() =>
                                setForm((current) => ({
                                  ...current,
                                  variants: current.variants.filter((item) => item.key !== variant.key),
                                }))
                              }
                              disabled={submitting}
                              className="inline-flex h-9 items-center gap-1.5 rounded-lg px-2 text-xs font-medium text-rose-300 transition hover:bg-rose-500/10 disabled:cursor-not-allowed disabled:opacity-60"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                              Remove
                            </button>
                          </div>

                          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <div>
                              <label className="mb-1.5 block text-xs font-medium text-muted">
                                Colour
                              </label>
                              <input
                                type="text"
                                value={variant.color}
                                onChange={(event) =>
                                  setForm((current) => ({
                                    ...current,
                                    variants: current.variants.map((item) =>
                                      item.key === variant.key ? { ...item, color: event.target.value } : item,
                                    ),
                                  }))
                                }
                                placeholder="e.g. Black"
                                className={INPUT_CLASS}
                                disabled={submitting}
                              />
                            </div>
                            <div>
                              <label className="mb-1.5 block text-xs font-medium text-muted">
                                Size
                              </label>
                              <input
                                type="text"
                                value={variant.size}
                                onChange={(event) =>
                                  setForm((current) => ({
                                    ...current,
                                    variants: current.variants.map((item) =>
                                      item.key === variant.key ? { ...item, size: event.target.value } : item,
                                    ),
                                  }))
                                }
                                placeholder="e.g. 45mm / XL"
                                className={INPUT_CLASS}
                                disabled={submitting}
                              />
                            </div>
                            <div>
                              <label className="mb-1.5 block text-xs font-medium text-muted">
                                Price override (PKR)
                              </label>
                              <input
                                type="number"
                                inputMode="decimal"
                                min="1"
                                step="1"
                                value={variant.price}
                                onChange={(event) =>
                                  setForm((current) => ({
                                    ...current,
                                    variants: current.variants.map((item) =>
                                      item.key === variant.key ? { ...item, price: event.target.value } : item,
                                    ),
                                  }))
                                }
                                placeholder="Leave blank to use base price"
                                className={INPUT_CLASS}
                                disabled={submitting}
                              />
                            </div>
                            <div>
                              <label className="mb-1.5 block text-xs font-medium text-muted">
                                Availability
                              </label>
                              <select
                                value={variant.inStock ? "true" : "false"}
                                onChange={(event) =>
                                  setForm((current) => ({
                                    ...current,
                                    variants: current.variants.map((item) =>
                                      item.key === variant.key
                                        ? { ...item, inStock: event.target.value === "true" }
                                        : item,
                                    ),
                                  }))
                                }
                                className={cn(INPUT_CLASS, "[&>option]:bg-navy-800")}
                                disabled={submitting}
                              >
                                <option value="true">In stock</option>
                                <option value="false">Out of stock</option>
                              </select>
                            </div>
                            <div className="sm:col-span-2">
                              <p className="mb-1.5 text-xs font-medium text-muted">Variant image</p>
                              <ImageDropzone
                                value={variant.file}
                                previewUrl={variant.existingImageUrl || null}
                                disabled={submitting}
                                onSelect={(file) =>
                                  setForm((current) => ({
                                    ...current,
                                    variants: current.variants.map((item) =>
                                      item.key === variant.key
                                        ? file
                                          ? { ...item, file }
                                          : { ...item, file: null, existingImageUrl: "", existingPublicId: null }
                                        : item,
                                    ),
                                  }))
                                }
                              />
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex flex-col-reverse gap-2 border-t border-hairline px-4 py-4 sm:flex-row sm:justify-end sm:px-6">
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={submitting}
                  className="inline-flex h-11 items-center justify-center rounded-xl border border-hairline px-4 text-sm font-medium text-muted transition hover:border-black/20 hover:text-black disabled:cursor-not-allowed disabled:opacity-60"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-accent px-5 text-sm font-semibold text-white transition hover:bg-accent-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/50 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {submitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  )}
                  {stage === "uploading"
                    ? "Uploading image…"
                    : editing
                      ? "Save changes"
                      : "Create product"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {deleteTarget ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-product-title"
        >
          <button
            type="button"
            aria-label="Cancel deletion"
            onClick={() => {
              if (!deleting) setDeleteTarget(null);
            }}
            className="absolute inset-0 cursor-default bg-black/40 backdrop-blur-sm"
          />
          <div className="relative z-10 w-full max-w-sm animate-modal-in rounded-2xl border border-hairline bg-navy-800 p-5 shadow-card">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-rose-400/30 bg-rose-500/10 text-rose-300">
              <Trash2 className="h-5 w-5" aria-hidden="true" />
            </span>
            <h2
              id="delete-product-title"
              className="mt-4 font-display text-lg font-semibold text-black"
            >
              Delete product?
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-muted">
              <span className="font-medium text-black">{deleteTarget.name}</span> will be
              permanently removed. This action cannot be undone.
            </p>
            <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                disabled={deleting}
                className="inline-flex h-11 items-center justify-center rounded-xl border border-hairline px-4 text-sm font-medium text-muted transition hover:border-black/20 hover:text-black disabled:cursor-not-allowed disabled:opacity-60"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void confirmDelete()}
                disabled={deleting}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-rose-500 px-4 text-sm font-semibold text-white transition hover:bg-rose-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-400/50 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {deleting ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                )}
                {deleting ? "Deleting…" : "Delete"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
