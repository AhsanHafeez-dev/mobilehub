"use client";

import { useEffect, useMemo, useState } from "react";
import { AlertCircle, CheckCircle2, Loader2, Pencil, Plus, Trash2, X } from "lucide-react";
import type { CategoryRecord } from "@/types";
import { cn } from "@/lib/utils";

type Notice = { type: "success" | "error"; message: string };

type ApiError = { error?: string; message?: string };

async function readJson(res: Response) {
  try { return await res.json(); } catch { return {}; }
}
function msg(data: any, fallback: string) {
  return (data && (data.error || data.message)) || fallback;
}

export function CategoryManager({ initialCategories }: { initialCategories: CategoryRecord[] }) {
  const [categories, setCategories] = useState<CategoryRecord[]>(initialCategories);
  const [name, setName] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState("");
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);

  // delete flow
  const [deleteTarget, setDeleteTarget] = useState<(CategoryRecord & { productCount?: number }) | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteMode, setDeleteMode] = useState<"MOVE_TO_CATEGORY" | "DELETE_PRODUCTS">("MOVE_TO_CATEGORY");
  const [moveTo, setMoveTo] = useState("");
  const [confirmText, setConfirmText] = useState("");

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(null), 4500);
    return () => clearTimeout(t);
  }, [notice]);

  const sorted = useMemo(() => [...categories].sort((a,b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0) || a.name.localeCompare(b.name)), [categories]);

  async function createCategory() {
    const trimmed = name.trim();
    if (trimmed.length < 2) { setNotice({ type: "error", message: "Category name must be at least 2 characters." }); return; }
    setSaving(true); setNotice(null);
    try {
      const res = await fetch("/api/admin/categories", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: trimmed }) });
      const data: any = await readJson(res);
      if (!res.ok) throw new Error(msg(data, "Could not create category."));
      setCategories((c) => [...c, data.category]);
      setName("");
      setNotice({ type: "success", message: "Category created." });
    } catch (e: any) {
      setNotice({ type: "error", message: e?.message || "Could not create category." });
    } finally { setSaving(false); }
  }

  function startEdit(c: CategoryRecord) { setEditingId(c.id); setEditingName(c.name); }
  function cancelEdit() { setEditingId(null); setEditingName(""); }

  async function saveEdit() {
    if (!editingId) return;
    const trimmed = editingName.trim();
    if (trimmed.length < 2) { setNotice({ type: "error", message: "Category name must be at least 2 characters." }); return; }
    setSaving(true); setNotice(null);
    try {
      const res = await fetch(`/api/admin/categories/${editingId}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: trimmed }) });
      const data: any = await readJson(res);
      if (!res.ok) throw new Error(msg(data, "Could not update category."));
      setCategories((list) => list.map((c) => c.id === editingId ? { ...c, ...data.category } : c));
      // if slug changed, products were updated server-side; admin products page will refresh on next load
      setNotice({ type: "success", message: "Category updated. Products in this category were updated too." });
      cancelEdit();
    } catch (e: any) {
      setNotice({ type: "error", message: e?.message || "Could not update category." });
    } finally { setSaving(false); }
  }

  async function openDelete(c: CategoryRecord) {
    setNotice(null);
    setDeleteTarget({ ...c });
    setDeleteMode("MOVE_TO_CATEGORY");
    setMoveTo(categories.find((x) => x.id !== c.id)?.slug || "");
    setConfirmText("");
    // fetch product count
    try {
      const res = await fetch(`/api/admin/categories/${c.id}?count=1`, { method: "GET" });
      // fallback: no GET by id route; use products count via lightweight endpoint not implemented.
      // We'll compute on delete attempt; but better show count now using a quick query endpoint.
      void res;
    } catch {}
  }

  // Load count when delete modal opens using a small client call to a dedicated endpoint
  useEffect(() => {
    if (!deleteTarget) return;
    let active = true;
    (async () => {
      try {
        const res = await fetch(`/api/admin/categories/${deleteTarget.id}/count`);
        const data: any = await readJson(res);
        if (active && res.ok && typeof data.count === "number") {
          setDeleteTarget((cur) => cur && cur.id === deleteTarget.id ? { ...cur, productCount: data.count } : cur);
        }
      } catch {}
    })();
    return () => { active = false; };
  }, [deleteTarget?.id]);

  async function confirmDelete() {
    if (!deleteTarget || deleteLoading) return;
    if ((deleteTarget.productCount ?? 0) > 0 && deleteMode === "DELETE_PRODUCTS" && confirmText.trim().toUpperCase() !== "DELETE") {
      setNotice({ type: "error", message: 'Type DELETE to confirm deleting all products in this category.' });
      return;
    }
    if ((deleteTarget.productCount ?? 0) > 0 && deleteMode === "MOVE_TO_CATEGORY" && !moveTo) {
      setNotice({ type: "error", message: "Choose a category to move products to." });
      return;
    }

    setDeleteLoading(true); setNotice(null);
    try {
      const res = await fetch(`/api/admin/categories/${deleteTarget.id}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: (deleteTarget.productCount ?? 0) > 0 ? deleteMode : "MOVE_TO_CATEGORY", moveToCategorySlug: deleteMode === "MOVE_TO_CATEGORY" ? moveTo : null }),
      });
      const data: any = await readJson(res);
      if (!res.ok) throw new Error(msg(data, "Could not delete category."));
      setCategories((list) => list.filter((c) => c.id !== deleteTarget.id));
      setNotice({ type: "success", message: (deleteTarget.productCount ?? 0) > 0
        ? (deleteMode === "DELETE_PRODUCTS" ? "Category and its products were deleted." : "Category deleted and products were moved.")
        : "Category deleted." });
      setDeleteTarget(null);
    } catch (e: any) {
      setNotice({ type: "error", message: e?.message || "Could not delete category." });
    } finally { setDeleteLoading(false); }
  }

  return (
    <div className="space-y-4">
      <div className="overflow-hidden rounded-2xl border border-hairline bg-navy-800">
        <div className="border-b border-hairline px-4 py-4 sm:px-6">
          <h1 className="font-display text-xl font-semibold text-black">Categories</h1>
          <p className="mt-1 text-xs text-muted">Add, rename, or remove categories. When removing a category that has products, you can move those products or delete them.</p>
        </div>

        {notice ? (
          <div className="px-4 pt-4 sm:px-6">
            <div role={notice.type === "error" ? "alert" : "status"} className={cn("flex items-start gap-2 rounded-xl border px-3 py-2.5 text-xs", notice.type === "error" ? "border-rose-400/30 bg-rose-500/10 text-rose-700" : "border-emerald-400/30 bg-emerald-500/10 text-emerald-700") }>
              {notice.type === "error" ? <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> : <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />}
              <span className="flex-1 leading-relaxed">{notice.message}</span>
              <button type="button" onClick={() => setNotice(null)} className="-mr-1 flex h-5 w-5 items-center justify-center rounded opacity-70 hover:opacity-100"><X className="h-3.5 w-3.5" /></button>
            </div>
          </div>
        ) : null}

        <div className="flex flex-col gap-2 border-b border-hairline px-4 py-4 sm:flex-row sm:px-6">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="New category name (e.g. Power Banks)"
            className="h-11 min-w-0 flex-1 rounded-xl border border-hairline bg-navy-900 px-3.5 text-sm text-black placeholder:text-muted/70 outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/20"
            disabled={saving}
          />
          <button type="button" onClick={() => void createCategory()} disabled={saving} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-accent px-4 text-sm font-semibold text-white transition hover:bg-accent-600 disabled:cursor-not-allowed disabled:opacity-60">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
            Add category
          </button>
        </div>

        <ul className="divide-y divide-hairline">
          {sorted.map((c) => (
            <li key={c.id} className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:px-6">
              <div className="min-w-0 flex-1">
                {editingId === c.id ? (
                  <input
                    value={editingName}
                    onChange={(e) => setEditingName(e.target.value)}
                    className="h-11 w-full rounded-xl border border-hairline bg-navy-900 px-3.5 text-sm text-black outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/20"
                    disabled={saving}
                  />
                ) : (
                  <>
                    <p className="font-medium text-black">{c.name}</p>
                    <p className="mt-0.5 text-xs text-muted">Slug: {c.slug}</p>
                  </>
                )}
              </div>
              <div className="flex items-center gap-2">
                {editingId === c.id ? (
                  <>
                    <button type="button" onClick={() => void saveEdit()} disabled={saving} className="inline-flex h-10 items-center justify-center rounded-xl bg-accent px-3 text-sm font-semibold text-white disabled:opacity-60">Save</button>
                    <button type="button" onClick={cancelEdit} disabled={saving} className="inline-flex h-10 items-center justify-center rounded-xl border border-hairline px-3 text-sm font-medium text-muted">Cancel</button>
                  </>
                ) : (
                  <>
                    <button type="button" onClick={() => startEdit(c)} className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-hairline text-muted hover:text-black" aria-label={`Edit ${c.name}`}><Pencil className="h-4 w-4" /></button>
                    <button type="button" onClick={() => void openDelete(c)} className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-hairline text-muted hover:border-rose-400/40 hover:text-rose-600" aria-label={`Delete ${c.name}`}><Trash2 className="h-4 w-4" /></button>
                  </>
                )}
              </div>
            </li>
          ))}
          {sorted.length === 0 ? <li className="px-4 py-10 text-center text-sm text-muted sm:px-6">No categories yet.</li> : null}
        </ul>
      </div>

      {deleteTarget ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <button type="button" className="absolute inset-0 bg-black/40" aria-label="Close" onClick={() => { if (!deleteLoading) setDeleteTarget(null); }} />
          <div className="relative z-10 w-full max-w-lg rounded-2xl border border-hairline bg-white p-5 shadow-card">
            <h2 className="font-display text-lg font-semibold text-black">Delete category</h2>
            <p className="mt-1 text-sm text-muted">
              You are deleting <span className="font-medium text-black">{deleteTarget.name}</span>.
            </p>

            {(deleteTarget.productCount ?? 0) > 0 ? (
              <div className="mt-4 space-y-3 rounded-xl border border-amber-300 bg-amber-50 p-3">
                <p className="text-sm text-black">
                  This category has <span className="font-semibold">{deleteTarget.productCount}</span> product(s). What should happen to them?
                </p>
                <label className="flex items-start gap-2 text-sm text-black">
                  <input type="radio" name="delete-mode" checked={deleteMode === "MOVE_TO_CATEGORY"} onChange={() => setDeleteMode("MOVE_TO_CATEGORY")} className="mt-1" />
                  <span>Move products to another category, then delete this category</span>
                </label>
                {deleteMode === "MOVE_TO_CATEGORY" ? (
                  <select value={moveTo} onChange={(e) => setMoveTo(e.target.value)} className="h-11 w-full rounded-xl border border-hairline bg-white px-3 text-sm text-black">
                    <option value="">Select category</option>
                    {categories.filter((c) => c.id !== deleteTarget.id).map((c) => (
                      <option key={c.id} value={c.slug}>{c.name}</option>
                    ))}
                  </select>
                ) : null}

                <label className="flex items-start gap-2 text-sm text-black">
                  <input type="radio" name="delete-mode" checked={deleteMode === "DELETE_PRODUCTS"} onChange={() => setDeleteMode("DELETE_PRODUCTS")} className="mt-1" />
                  <span>Delete this category and delete all its products</span>
                </label>
                {deleteMode === "DELETE_PRODUCTS" ? (
                  <div>
                    <p className="text-xs text-rose-700">This will permanently delete the products. Type <span className="font-semibold">DELETE</span> to confirm.</p>
                    <input value={confirmText} onChange={(e) => setConfirmText(e.target.value)} placeholder="Type DELETE" className="mt-2 h-11 w-full rounded-xl border border-hairline bg-white px-3 text-sm text-black" />
                  </div>
                ) : null}
              </div>
            ) : (
              <p className="mt-4 text-sm text-muted">This category has no products. It can be deleted safely.</p>
            )}

            <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button type="button" onClick={() => setDeleteTarget(null)} disabled={deleteLoading} className="inline-flex h-11 items-center justify-center rounded-xl border border-hairline px-4 text-sm font-medium text-muted">Cancel</button>
              <button type="button" onClick={() => void confirmDelete()} disabled={deleteLoading} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-rose-500 px-4 text-sm font-semibold text-white disabled:opacity-60">
                {deleteLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                {deleteLoading ? "Deleting..." : "Delete category"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
