"use client";
import { useEffect, useState, useMemo, useRef } from "react";
import { useRouter } from "next/navigation";
import { Search, LayoutDashboard, Layers, Settings, Sun, Moon, FileText, ArrowRight, X } from "lucide-react";
import { useBoardStore } from "@/store/board-store";
import { useTheme } from "@/components/providers";
import { searchCards } from "@/lib/actions/card-extras";

type CommandPaletteProps = {
  workspaces: { id: string; name: string }[];
  boards: { id: string; title: string; workspaceId: string; isArchived: boolean; backgroundColor?: string | null }[];
};

type CommandItem = {
  id: string;
  group: "Navigasi" | "Papan" | "Kartu" | "Aksi";
  label: string;
  meta?: string;
  onSelect: () => void;
  icon: React.ReactNode;
};

export function CommandPalette({ workspaces, boards }: CommandPaletteProps) {
  const router = useRouter();
  const { isCommandPaletteOpen, setCommandPaletteOpen } = useBoardStore();
  const { theme, toggleTheme } = useTheme();
  const [query, setQuery] = useState("");
  const [cardResults, setCardResults] = useState<any[]>([]);
  const [searching, setSearching] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onGlobalKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCommandPaletteOpen(!useBoardStore.getState().isCommandPaletteOpen);
      } else if (e.key === "Escape" && useBoardStore.getState().isCommandPaletteOpen) {
        setCommandPaletteOpen(false);
      }
    };
    window.addEventListener("keydown", onGlobalKey);
    return () => window.removeEventListener("keydown", onGlobalKey);
  }, [setCommandPaletteOpen]);

  useEffect(() => {
    if (isCommandPaletteOpen) {
      setQuery("");
      setCardResults([]);
      setActiveIndex(0);
      setTimeout(() => inputRef.current?.focus(), 10);
    }
  }, [isCommandPaletteOpen]);

  useEffect(() => {
    if (!isCommandPaletteOpen) return;
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setCardResults([]);
      setSearching(false);
      return;
    }
    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await searchCards(trimmed);
        setCardResults(res);
      } catch {
        setCardResults([]);
      } finally {
        setSearching(false);
      }
    }, 220);
    return () => clearTimeout(timer);
  }, [query, isCommandPaletteOpen]);

  const items = useMemo<CommandItem[]>(() => {
    const q = query.trim().toLowerCase();
    const list: CommandItem[] = [];

    const navItems: CommandItem[] = [
      {
        id: "nav-boards",
        group: "Navigasi",
        label: "Semua Papan",
        meta: "/boards",
        icon: <LayoutDashboard className="h-4 w-4" aria-hidden="true" />,
        onSelect: () => router.push("/boards"),
      },
      {
        id: "nav-templates",
        group: "Navigasi",
        label: "Template Papan",
        meta: "/templates",
        icon: <Layers className="h-4 w-4" aria-hidden="true" />,
        onSelect: () => router.push("/templates"),
      },
      ...workspaces.map((ws) => ({
        id: `nav-ws-${ws.id}`,
        group: "Navigasi" as const,
        label: `Pengaturan ${ws.name}`,
        meta: "Workspace",
        icon: <Settings className="h-4 w-4" aria-hidden="true" />,
        onSelect: () => router.push(`/w/${ws.id}/settings`),
      })),
    ];

    for (const item of navItems) {
      if (!q || item.label.toLowerCase().includes(q) || (item.meta ?? "").toLowerCase().includes(q)) {
        list.push(item);
      }
    }

    const activeBoards = boards.filter((b) => !b.isArchived);
    for (const b of activeBoards) {
      if (!q || b.title.toLowerCase().includes(q)) {
        list.push({
          id: `board-${b.id}`,
          group: "Papan",
          label: b.title,
          meta: "Buka papan",
          icon: (
            <span
              className="h-4 w-4 rounded-sm border border-border-subtle shrink-0"
              style={{ backgroundColor: b.backgroundColor || "#2C3E35" }}
              aria-hidden="true"
            />
          ),
          onSelect: () => router.push(`/b/${b.id}`),
        });
      }
    }

    for (const c of cardResults) {
      if (!c.boardId) continue;
      list.push({
        id: `card-${c.id}`,
        group: "Kartu",
        label: c.title,
        meta: `${c.boardTitle} / ${c.listTitle}`,
        icon: <FileText className="h-4 w-4" aria-hidden="true" />,
        onSelect: () => router.push(`/b/${c.boardId}?card=${c.id}`),
      });
    }

    const themeLabel = theme === "dark" ? "Ubah ke mode terang" : "Ubah ke mode gelap";
    if (!q || themeLabel.toLowerCase().includes(q) || "tema".includes(q) || "theme".includes(q)) {
      list.push({
        id: "action-theme",
        group: "Aksi",
        label: themeLabel,
        meta: "Tampilan",
        icon: theme === "dark" ? <Sun className="h-4 w-4" aria-hidden="true" /> : <Moon className="h-4 w-4" aria-hidden="true" />,
        onSelect: () => toggleTheme(),
      });
    }

    return list;
  }, [query, workspaces, boards, cardResults, theme, router, toggleTheme]);

  useEffect(() => {
    setActiveIndex(0);
  }, [items.length, query]);

  if (!isCommandPaletteOpen) return null;

  function runItem(item: CommandItem) {
    setCommandPaletteOpen(false);
    item.onSelect();
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((i) => (items.length ? (i + 1) % items.length : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((i) => (items.length ? (i - 1 + items.length) % items.length : 0));
    } else if (e.key === "Enter" && items[activeIndex]) {
      e.preventDefault();
      runItem(items[activeIndex]);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Command Palette"
      className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] px-4"
    >
      <div
        className="fixed inset-0 bg-black/55 backdrop-blur-[2px]"
        onClick={() => setCommandPaletteOpen(false)}
      />
      <div
        onKeyDown={onKeyDown}
        className="relative z-10 w-full max-w-[560px] rounded-xl border border-border-subtle bg-surface text-ink shadow-2xl overflow-hidden"
      >
        <div className="flex items-center gap-2.5 px-4 h-12 border-b border-border-subtle">
          <Search className="h-4 w-4 text-ink-muted shrink-0" aria-hidden="true" />
          <label htmlFor="command-palette-input" className="sr-only">
            Cari papan, kartu, atau perintah
          </label>
          <input
            ref={inputRef}
            id="command-palette-input"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari papan, kartu, atau perintah..."
            className="flex-1 bg-transparent text-sm text-ink placeholder:text-ink-muted focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setCommandPaletteOpen(false)}
            aria-label="Tutup command palette"
            className="h-8 w-8 grid place-items-center rounded-md text-ink-muted hover:bg-recessed hover:text-ink"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="max-h-[360px] overflow-y-auto studio-scrollbar py-2">
          {searching && (
            <p className="px-4 py-2 text-xs text-ink-muted">Mencari kartu lintas papan...</p>
          )}
          {items.length === 0 ? (
            <div className="px-4 py-8 text-center">
              <p className="text-sm font-medium text-ink">Tidak ada hasil cocok</p>
              <p className="text-xs text-ink-muted mt-1">
                Coba kata kunci lain atau ketik minimal 2 huruf untuk mencari kartu.
              </p>
            </div>
          ) : (
            <ul role="listbox" aria-label="Daftar perintah">
              {items.map((item, idx) => {
                const isSelected = idx === activeIndex;
                return (
                  <li key={item.id} role="option" aria-selected={isSelected}>
                    <button
                      type="button"
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => runItem(item)}
                      className={`w-full px-4 py-2.5 flex items-center gap-3 text-left text-sm transition-colors ${
                        isSelected ? "bg-recessed text-ink" : "text-ink hover:bg-recessed/60"
                      }`}
                    >
                      <span className="text-ink-muted shrink-0">{item.icon}</span>
                      <span className="flex-1 min-w-0 truncate font-medium">{item.label}</span>
                      <span className="text-xs font-mono text-ink-muted shrink-0">{item.meta}</span>
                      {isSelected && <ArrowRight className="h-3.5 w-3.5 text-terracotta shrink-0" aria-hidden="true" />}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="px-4 py-2 border-t border-border-subtle bg-recessed/50 flex items-center justify-between text-[11px] font-mono text-ink-muted">
          <span>Panah atas/bawah untuk pilih, Enter untuk buka</span>
          <span>Esc tutup</span>
        </div>
      </div>
    </div>
  );
}
