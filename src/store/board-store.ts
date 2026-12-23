"use client";
import { create } from "zustand";
import type { CardPriority } from "@/lib/templates";

export type DueFilter = "all" | "overdue" | "today" | "week" | "no-date";
export type CardSort = "position" | "due" | "title" | "checklist" | "priority";
export type BoardView = "kanban" | "table" | "calendar";

type BoardStore = {
  filterKeyword: string;
  filterLabels: string[];
  filterMembers: string[];
  filterPriorities: CardPriority[];
  dueFilter: DueFilter;
  showArchived: boolean;
  cardSort: CardSort;
  boardView: BoardView;
  isSidebarCollapsed: boolean;
  isMobileSidebarOpen: boolean;
  isCommandPaletteOpen: boolean;
  setFilterKeyword: (v: string) => void;
  toggleLabel: (id: string) => void;
  toggleMember: (id: string) => void;
  togglePriority: (p: CardPriority) => void;
  setDueFilter: (v: DueFilter) => void;
  setShowArchived: (v: boolean) => void;
  setCardSort: (v: CardSort) => void;
  setBoardView: (v: BoardView) => void;
  clearFilters: () => void;
  setSidebarCollapsed: (v: boolean) => void;
  toggleSidebar: () => void;
  setMobileSidebarOpen: (v: boolean) => void;
  setCommandPaletteOpen: (v: boolean) => void;
};

export const useBoardStore = create<BoardStore>((set) => ({
  filterKeyword: "",
  filterLabels: [],
  filterMembers: [],
  filterPriorities: [],
  dueFilter: "all",
  showArchived: false,
  cardSort: "position",
  boardView: "kanban",
  isSidebarCollapsed: false,
  isMobileSidebarOpen: false,
  isCommandPaletteOpen: false,
  setFilterKeyword: (v) => set({ filterKeyword: v }),
  toggleLabel: (id) =>
    set((s) => ({
      filterLabels: s.filterLabels.includes(id)
        ? s.filterLabels.filter((x) => x !== id)
        : [...s.filterLabels, id],
    })),
  toggleMember: (id) =>
    set((s) => ({
      filterMembers: s.filterMembers.includes(id)
        ? s.filterMembers.filter((x) => x !== id)
        : [...s.filterMembers, id],
    })),
  togglePriority: (p) =>
    set((s) => ({
      filterPriorities: s.filterPriorities.includes(p)
        ? s.filterPriorities.filter((x) => x !== p)
        : [...s.filterPriorities, p],
    })),
  setDueFilter: (dueFilter) => set({ dueFilter }),
  setShowArchived: (showArchived) => set({ showArchived }),
  setCardSort: (cardSort) => set({ cardSort }),
  setBoardView: (boardView) => set({ boardView }),
  clearFilters: () =>
    set({
      filterKeyword: "",
      filterLabels: [],
      filterMembers: [],
      filterPriorities: [],
      dueFilter: "all",
    }),
  setSidebarCollapsed: (v) => set({ isSidebarCollapsed: v }),
  toggleSidebar: () => set((s) => ({ isSidebarCollapsed: !s.isSidebarCollapsed })),
  setMobileSidebarOpen: (v) => set({ isMobileSidebarOpen: v }),
  setCommandPaletteOpen: (v) => set({ isCommandPaletteOpen: v }),
}));
