"use client";
import { useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { useBoardStore } from "@/store/board-store";
import { LayoutDashboard, ChevronsLeft, ChevronsRight, Layers, Settings, X, Command } from "lucide-react";

type SidebarProps = {
  workspaces: { id: string; name: string }[];
  boards: {
    id: string;
    title: string;
    workspaceId: string;
    isArchived: boolean;
    imageThumbUrl: string | null;
    backgroundColor?: string | null;
  }[];
};

function NavContent({
  workspaces,
  boards,
  pathname,
  onNavigate,
}: SidebarProps & { pathname: string; onNavigate?: () => void }) {
  const { setCommandPaletteOpen } = useBoardStore();
  const primaryLinks = [
    { href: "/boards", label: "Papan", icon: LayoutDashboard, active: pathname === "/boards" },
    { href: "/templates", label: "Template", icon: Layers, active: pathname === "/templates" },
    ...(workspaces[0]
      ? [
          {
            href: `/w/${workspaces[0].id}/settings`,
            label: "Pengaturan",
            icon: Settings,
            active: pathname.startsWith("/w/"),
          },
        ]
      : []),
  ];

  return (
    <nav aria-label="Navigasi ruang kerja" className="p-3 space-y-6 overflow-y-auto flex-1 studio-scrollbar">
      <div className="space-y-1">
        <p className="px-2.5 pb-1 font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">
          Navigasi
        </p>
        {primaryLinks.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              aria-current={item.active ? "page" : undefined}
              className={cn(
                "relative flex items-center gap-2.5 min-h-[40px] px-3 rounded-lg text-sm transition-colors",
                item.active
                  ? "bg-recessed text-ink font-semibold"
                  : "text-ink-muted hover:bg-recessed/60 hover:text-ink font-medium"
              )}
            >
              {item.active && (
                <span
                  aria-hidden="true"
                  className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r bg-terracotta"
                />
              )}
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}

        <button
          type="button"
          onClick={() => {
            onNavigate?.();
            setCommandPaletteOpen(true);
          }}
          className="w-full flex items-center gap-2.5 min-h-[40px] px-3 rounded-lg text-sm font-medium text-ink-muted hover:bg-recessed/60 hover:text-ink transition-colors"
        >
          <Command className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="flex-1 text-left">Pencarian cepat</span>
          <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-recessed text-ink-muted">
            Ctrl+K
          </span>
        </button>
      </div>

      <div>
        <p className="px-2.5 pb-2 font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">
          Workspaces
        </p>
        <div className="space-y-4">
          {workspaces.map((ws) => {
            const wsBoards = boards.filter((b) => b.workspaceId === ws.id && !b.isArchived);
            return (
              <div key={ws.id} className="space-y-1.5">
                <div className="flex items-center gap-2 px-2">
                  <span className="h-6 w-6 rounded-md bg-ink text-canvas flex items-center justify-center font-mono text-xs font-medium shrink-0">
                    {ws.name[0]?.toUpperCase()}
                  </span>
                  <span className="text-xs font-semibold text-ink truncate flex-1">{ws.name}</span>
                  <Link
                    href={`/w/${ws.id}/settings`}
                    onClick={onNavigate}
                    aria-label={`Pengaturan workspace ${ws.name}`}
                    className="h-7 w-7 grid place-items-center rounded-md text-ink-muted hover:text-ink hover:bg-recessed shrink-0"
                  >
                    <Settings className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>

                <div className="space-y-0.5 pl-1">
                  {wsBoards.length > 0 ? (
                    wsBoards.map((b) => {
                      const active = pathname === `/b/${b.id}`;
                      return (
                        <Link
                          key={b.id}
                          href={`/b/${b.id}`}
                          onClick={onNavigate}
                          aria-current={active ? "page" : undefined}
                          className={cn(
                            "relative flex items-center gap-2.5 min-h-[38px] px-2.5 rounded-lg text-sm transition-colors",
                            active
                              ? "bg-recessed text-ink font-semibold"
                              : "text-ink-muted hover:bg-recessed/60 hover:text-ink"
                          )}
                        >
                          {active && (
                            <span
                              aria-hidden="true"
                              className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r bg-terracotta"
                            />
                          )}
                          <span
                            aria-hidden="true"
                            className="h-4 w-5 rounded shrink-0 bg-cover bg-center border border-border-subtle"
                            style={
                              b.imageThumbUrl
                                ? { backgroundImage: `url(${b.imageThumbUrl})` }
                                : { backgroundColor: b.backgroundColor || "#2C3E35" }
                            }
                          />
                          <span className="truncate">{b.title}</span>
                        </Link>
                      );
                    })
                  ) : (
                    <p className="text-xs text-ink-muted px-2.5 py-1.5">Belum ada papan aktif</p>
                  )}
                </div>
              </div>
            );
          })}
          {workspaces.length === 0 && (
            <p className="text-xs text-ink-muted px-2.5">Belum ada workspace.</p>
          )}
        </div>
      </div>
    </nav>
  );
}

export function Sidebar({ workspaces, boards }: SidebarProps) {
  const pathname = usePathname();
  const { isSidebarCollapsed, toggleSidebar, isMobileSidebarOpen, setMobileSidebarOpen } = useBoardStore();

  useEffect(() => {
    if (!isMobileSidebarOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileSidebarOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isMobileSidebarOpen, setMobileSidebarOpen]);

  return (
    <>
      {/* Desktop rail */}
      {isSidebarCollapsed ? (
        <aside
          aria-label="Navigasi ringkas"
          className="hidden md:flex w-[60px] shrink-0 bg-surface border-r border-border-subtle flex-col items-center py-3 gap-2"
        >
          <button
            type="button"
            onClick={toggleSidebar}
            aria-label="Buka sidebar"
            aria-expanded={false}
            className="h-10 w-10 grid place-items-center rounded-lg border border-border-subtle bg-canvas text-ink hover:bg-recessed"
          >
            <ChevronsRight className="h-4 w-4" aria-hidden="true" />
          </button>
          <Link
            href="/boards"
            aria-label="Papan"
            aria-current={pathname === "/boards" ? "page" : undefined}
            className={cn(
              "relative h-10 w-10 grid place-items-center rounded-lg transition-colors",
              pathname === "/boards"
                ? "bg-recessed text-ink"
                : "text-ink-muted hover:bg-recessed/60 hover:text-ink"
            )}
          >
            {pathname === "/boards" && (
              <span aria-hidden="true" className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r bg-terracotta" />
            )}
            <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Link
            href="/templates"
            aria-label="Template"
            aria-current={pathname === "/templates" ? "page" : undefined}
            className={cn(
              "relative h-10 w-10 grid place-items-center rounded-lg transition-colors",
              pathname === "/templates"
                ? "bg-recessed text-ink"
                : "text-ink-muted hover:bg-recessed/60 hover:text-ink"
            )}
          >
            {pathname === "/templates" && (
              <span aria-hidden="true" className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r bg-terracotta" />
            )}
            <Layers className="h-4 w-4" aria-hidden="true" />
          </Link>
          {workspaces[0] && (
            <Link
              href={`/w/${workspaces[0].id}/settings`}
              aria-label="Pengaturan workspace"
              aria-current={pathname.startsWith("/w/") ? "page" : undefined}
              className={cn(
                "relative h-10 w-10 grid place-items-center rounded-lg transition-colors",
                pathname.startsWith("/w/")
                  ? "bg-recessed text-ink"
                  : "text-ink-muted hover:bg-recessed/60 hover:text-ink"
              )}
            >
              {pathname.startsWith("/w/") && (
                <span aria-hidden="true" className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r bg-terracotta" />
              )}
              <Settings className="h-4 w-4" aria-hidden="true" />
            </Link>
          )}
        </aside>
      ) : (
        <aside className="hidden md:flex w-[256px] shrink-0 bg-surface border-r border-border-subtle flex-col">
          <div className="h-12 flex items-center justify-between px-3 border-b border-border-subtle">
            <span className="font-mono text-[11px] tracking-[0.12em] uppercase text-ink-muted">
              Ruang Kerja
            </span>
            <button
              type="button"
              onClick={toggleSidebar}
              aria-label="Ciutkan sidebar"
              aria-expanded={true}
              className="h-8 w-8 grid place-items-center rounded-md text-ink-muted hover:text-ink hover:bg-recessed"
            >
              <ChevronsLeft className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
          <NavContent workspaces={workspaces} boards={boards} pathname={pathname} />
        </aside>
      )}

      {/* Mobile sheet drawer */}
      {isMobileSidebarOpen && (
        <div
          id="mobile-sidebar-drawer"
          role="dialog"
          aria-modal="true"
          aria-label="Menu navigasi"
          className="fixed inset-0 z-50 md:hidden flex"
        >
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setMobileSidebarOpen(false)}
          />
          <aside className="relative z-10 w-[280px] max-w-[85vw] bg-surface text-ink border-r border-border-subtle flex flex-col h-full shadow-2xl">
            <div className="h-14 flex items-center justify-between px-4 border-b border-border-subtle">
              <span className="font-mono text-xs tracking-[0.12em] uppercase text-ink">Ruang Kerja</span>
              <button
                type="button"
                onClick={() => setMobileSidebarOpen(false)}
                aria-label="Tutup menu navigasi"
                className="h-10 w-10 grid place-items-center rounded-lg hover:bg-recessed text-ink"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <NavContent
              workspaces={workspaces}
              boards={boards}
              pathname={pathname}
              onNavigate={() => setMobileSidebarOpen(false)}
            />
          </aside>
        </div>
      )}
    </>
  );
}
