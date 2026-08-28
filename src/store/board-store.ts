"use client";
import { create } from "zustand";

type BoardStore = {
  filterKeyword: string;
  filterLabels: string[];
  isSidebarCollapsed: boolean;
  setFilterKeyword: (v: string) => void;
  toggleLabel: (id: string) => void;
  clearFilters: () => void;
  setSidebarCollapsed: (v: boolean) => void;
  toggleSidebar: () => void;
};

export const useBoardStore = create<BoardStore>((set) => ({
  filterKeyword: "",
  filterLabels: [],
  isSidebarCollapsed: false,
  setFilterKeyword: (v) => set({ filterKeyword: v }),
  toggleLabel: (id) => set((s) => ({ filterLabels: s.filterLabels.includes(id) ? s.filterLabels.filter((x) => x !== id) : [...s.filterLabels, id] })),
  clearFilters: () => set({ filterKeyword: "", filterLabels: [] }),
  setSidebarCollapsed: (v) => set({ isSidebarCollapsed: v }),
  toggleSidebar: () => set((s) => ({ isSidebarCollapsed: !s.isSidebarCollapsed })),
}));
