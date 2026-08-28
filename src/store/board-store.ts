"use client";
import { create } from "zustand";

export type DueFilter = "all" | "overdue" | "today" | "week" | "no-date";
export type CardSort = "position" | "due" | "title" | "checklist";

type BoardStore = {
  filterKeyword: string;
  filterLabels: string[];
  filterMembers: string[];
  dueFilter: DueFilter;
  showArchived: boolean;
  cardSort: CardSort;
  isSidebarCollapsed: boolean;
  setFilterKeyword: (v: string) => void;
  toggleLabel: (id: string) => void;
  toggleMember: (id: string) => void;
  setDueFilter: (v: DueFilter) => void;
  setShowArchived: (v: boolean) => void;
  setCardSort: (v: CardSort) => void;
  clearFilters: () => void;
  setSidebarCollapsed: (v: boolean) => void;
  toggleSidebar: () => void;
};

export const useBoardStore = create<BoardStore>((set) => ({
  filterKeyword: "",
  filterLabels: [],
  filterMembers: [],
  dueFilter: "all",
  showArchived: false,
  cardSort: "position",
  isSidebarCollapsed: false,
  setFilterKeyword: (v) => set({ filterKeyword: v }),
  toggleLabel: (id) => set((s) => ({ filterLabels: s.filterLabels.includes(id) ? s.filterLabels.filter((x) => x !== id) : [...s.filterLabels, id] })),
  toggleMember: (id) => set((s) => ({ filterMembers: s.filterMembers.includes(id) ? s.filterMembers.filter((x) => x !== id) : [...s.filterMembers, id] })),
  setDueFilter: (dueFilter) => set({ dueFilter }),
  setShowArchived: (showArchived) => set({ showArchived }),
  setCardSort: (cardSort) => set({ cardSort }),
  clearFilters: () => set({ filterKeyword: "", filterLabels: [], filterMembers: [], dueFilter: "all" }),
  setSidebarCollapsed: (v) => set({ isSidebarCollapsed: v }),
  toggleSidebar: () => set((s) => ({ isSidebarCollapsed: !s.isSidebarCollapsed })),
}));
