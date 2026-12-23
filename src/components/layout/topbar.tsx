"use client";
import { useEffect, useState } from "react";
import { Search, LogOut, X, Menu, FileText } from "lucide-react";
import { signOut, useSession } from "next-auth/react";
import Link from "next/link";
import { useBoardStore } from "@/store/board-store";
import { searchCards } from "@/lib/actions/card-extras";
import { KanbanMark } from "@/components/ui/kanban-mark";
import { ThemeToggle } from "@/components/ui/theme-toggle";

function UserInitials({ name, email }: { name?: string | null; email?: string | null }) {
  const source = (name || email || "U").trim();
  const initials = source
    .split(/\s+/)
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase())
    .join("");
  return (
    <span
      aria-hidden="true"
      className="h-8 w-8 rounded-full bg-ink text-canvas font-mono text-xs font-medium grid place-items-center shrink-0"
    >
      {initials || "U"}
    </span>
  );
}

export function Topbar() {
  const { data: session } = useSession();
  const {
    filterKeyword,
    setFilterKeyword,
    isMobileSidebarOpen,
    setMobileSidebarOpen,
    setCommandPaletteOpen,
  } = useBoardStore();
  const [globalResults, setGlobalResults] = useState<any[]>([]);
  const [showResults, setShowResults] = useState(false);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    const trimmed = filterKeyword.trim();
    if (trimmed.length < 2) {
      setGlobalResults([]);
      setShowResults(false);
      return;
    }
    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await searchCards(trimmed);
        setGlobalResults(res);
        setShowResults(true);
      } catch {
        setGlobalResults([]);
      } finally {
        setSearching(false);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [filterKeyword]);

  return (
    <header className="h-14 bg-surface text-ink border-b border-border-subtle flex items-center gap-2 sm:gap-3 px-3 sm:px-4 shrink-0 relative z-30">
      <button
        type="button"
        onClick={() => setMobileSidebarOpen(!isMobileSidebarOpen)}
        aria-label={isMobileSidebarOpen ? "Tutup menu navigasi" : "Buka menu navigasi"}
        aria-expanded={isMobileSidebarOpen}
        aria-controls="mobile-sidebar-drawer"
        className="md:hidden h-10 w-10 grid place-items-center rounded-lg border border-border-subtle bg-canvas text-ink hover:bg-recessed shrink-0"
      >
        {isMobileSidebarOpen ? (
          <X className="h-4 w-4" aria-hidden="true" />
        ) : (
          <Menu className="h-4 w-4" aria-hidden="true" />
        )}
      </button>

      <Link href="/boards" className="flex items-center gap-2.5 shrink-0 min-h-[40px]">
        <KanbanMark className="h-7 w-7" />
        <span className="font-mono text-xs tracking-[0.14em] font-medium hidden sm:inline">KANBAN</span>
      </Link>

      <div className="flex items-center gap-2 flex-1 max-w-md ml-1 sm:ml-4 relative">
        <div className="relative flex-1">
          <Search
            className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-ink-muted pointer-events-none"
            aria-hidden="true"
          />
          <label htmlFor="topbar-search" className="sr-only">
            Cari kartu atau saring papan
          </label>
          <input
            id="topbar-search"
            placeholder="Saring kartu atau cari..."
            value={filterKeyword}
            onChange={(e) => setFilterKeyword(e.target.value)}
            onFocus={() => {
              if (globalResults.length) setShowResults(true);
            }}
            onBlur={() => setTimeout(() => setShowResults(false), 180)}
            className="w-full h-9 pl-9 pr-9 rounded-lg bg-canvas placeholder:text-ink-muted text-sm text-ink border border-border-subtle focus:border-terracotta focus:outline-none"
          />
          {filterKeyword && (
            <button
              type="button"
              onClick={() => setFilterKeyword("")}
              aria-label="Hapus kata kunci pencarian"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 h-7 w-7 grid place-items-center rounded-md hover:bg-recessed text-ink-muted hover:text-ink"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => setCommandPaletteOpen(true)}
          aria-label="Buka Command Palette (Ctrl+K)"
          className="hidden sm:inline-flex items-center gap-1.5 h-9 px-2.5 rounded-lg border border-border-subtle bg-canvas text-xs font-mono text-ink-muted hover:text-ink hover:bg-recessed shrink-0"
        >
          <span>Ctrl+K</span>
        </button>

        {showResults && (
          <div className="absolute top-[42px] left-0 right-0 bg-surface rounded-xl shadow-xl border border-border-subtle text-ink max-h-[360px] overflow-y-auto z-40">
            <div className="px-3 py-2 border-b border-border-subtle flex items-center justify-between">
              <span className="text-xs font-medium text-ink-muted">
                {searching
                  ? "Mencari kartu..."
                  : globalResults.length
                  ? `${globalResults.length} kartu ditemukan`
                  : "Tidak ada kartu yang cocok"}
              </span>
              <button
                type="button"
                onClick={() => setShowResults(false)}
                aria-label="Tutup hasil pencarian"
                className="h-7 w-7 grid place-items-center rounded-md hover:bg-recessed"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
            {globalResults.length > 0 ? (
              <div className="py-1 divide-y divide-border-subtle/50">
                {globalResults.map((c: any) => (
                  <Link
                    key={c.id}
                    href={c.boardId ? `/b/${c.boardId}?card=${c.id}` : "/boards"}
                    onClick={() => setShowResults(false)}
                    className="px-3 py-2.5 hover:bg-recessed/70 flex items-start gap-2.5 transition-colors"
                  >
                    <FileText className="h-4 w-4 text-ink-muted mt-0.5 shrink-0" aria-hidden="true" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate text-ink">{c.title}</p>
                      <p className="text-xs text-ink-muted truncate">
                        {c.boardTitle} / {c.listTitle}
                      </p>
                    </div>
                    <span className="text-[11px] font-mono text-ink-muted shrink-0">
                      {c.isCompleted
                        ? "Selesai"
                        : c.dueDate
                        ? new Date(c.dueDate).toLocaleDateString("id-ID", { day: "numeric", month: "short" })
                        : ""}
                    </span>
                  </Link>
                ))}
              </div>
            ) : !searching ? (
              <p className="px-3 py-6 text-center text-xs text-ink-muted">
                Tidak ada kartu yang cocok dengan kata kunci tersebut.
              </p>
            ) : null}
          </div>
        )}
      </div>

      <div className="ml-auto flex items-center gap-2 shrink-0">
        <ThemeToggle />

        {session?.user && (
          <div className="flex items-center gap-2 pl-1">
            {session.user.image ? (
              <img
                src={session.user.image}
                alt={session.user.name ?? "Pengguna"}
                width={32}
                height={32}
                className="h-8 w-8 rounded-full object-cover border border-border-subtle"
              />
            ) : (
              <UserInitials name={session.user.name} email={session.user.email} />
            )}
            <span className="hidden lg:inline text-sm font-medium max-w-[140px] truncate text-ink">
              {session.user.name ?? session.user.email}
            </span>
            <button
              type="button"
              onClick={() => signOut({ callbackUrl: "/" })}
              aria-label="Keluar dari akun"
              title="Keluar"
              className="h-9 w-9 grid place-items-center rounded-lg border border-border-subtle bg-canvas text-ink hover:bg-recessed"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
