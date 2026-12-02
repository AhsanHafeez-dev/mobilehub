"use client";

import { create } from "zustand";
import type { Category } from "@/types";

export type SortOption = "NEWEST" | "PRICE_ASC" | "PRICE_DESC";
export type CategoryFilter = "ALL" | Category;

export interface UIState {
  query: string;
  category: CategoryFilter;
  sort: SortOption;
  isCartOpen: boolean;
  setQuery: (query: string) => void;
  setCategory: (category: CategoryFilter) => void;
  setSort: (sort: SortOption) => void;
  openCart: () => void;
  closeCart: () => void;
  toggleCart: () => void;
}

export const useUIStore = create<UIState>((set) => ({
  query: "",
  category: "ALL",
  sort: "NEWEST",
  isCartOpen: false,

  setQuery: (query) => set({ query }),
  setCategory: (category) => set({ category }),
  setSort: (sort) => set({ sort }),
  openCart: () => set({ isCartOpen: true }),
  closeCart: () => set({ isCartOpen: false }),
  toggleCart: () => set((state) => ({ isCartOpen: !state.isCartOpen })),
}));
