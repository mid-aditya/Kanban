"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { useBoardStore } from "@/store/board-store";
import { LayoutDashboard, ChevronsLeft, ChevronsRight, Layers, Settings } from "lucide-react";

export function Sidebar({ workspaces, boards }: { workspaces: { id: string; name: string }[]; boards: { id: string; title: string; imageThumbUrl: string | null }[] }) {
  const pathname = usePathname();
  const { isSidebarCollapsed, toggleSidebar } = useBoardStore();

  if (isSidebarCollapsed) {
    return (
      <aside className="w-[56px] shrink-0 bg-[#0A0A0A] text-white flex flex-col items-center py-3 gap-2">
        <button onClick={toggleSidebar} className="h-9 w-9 grid place-items-center rounded-full bg-white/10 hover:bg-white/15"><ChevronsRight className="h-4 w-4" /></button>
        <Link href="/boards" className={cn("h-9 w-9 grid place-items-center rounded-full", pathname === "/boards" ? "bg-white text-[#0A0A0A]" : "bg-white/10 hover:bg-white/15")}><LayoutDashboard className="h-4 w-4" /></Link>
      </aside>
    );
  }

  return (
    <aside className="w-[260px] shrink-0 bg-[#FCFCF9] border-r border-[#0A0A0A]/10 flex flex-col">
      <div className="h-14 flex items-center justify-between px-3 border-b border-[#0A0A0A]/10">
        <Link href="/boards" className="flex items-center gap-2">
          <span className="h-7 w-7 rounded-lg bg-[#0A0A0A] grid place-items-center">
            <span className="grid grid-cols-2 gap-[2px]">
              <span className="h-[7px] w-[7px] rounded-[2px] bg-[#E8B44A]" />
              <span className="h-[7px] w-[7px] rounded-[2px] bg-white" />
              <span className="h-[7px] w-[7px] rounded-[2px] bg-white/60" />
              <span className="h-[7px] w-[7px] rounded-[2px] bg-[#D96B4C]" />
            </span>
          </span>
          <span className="font-mono text-[11px] tracking-[0.18em] font-medium">KANBAN</span>
        </Link>
        <button onClick={toggleSidebar} className="h-8 w-8 grid place-items-center rounded-full hover:bg-[#0A0A0A]/5"><ChevronsLeft className="h-4 w-4 text-[#6B6B6B]" /></button>
      </div>

      <nav className="p-3 space-y-5 overflow-auto flex-1 trello-scrollbar">
        <div className="space-y-1">
          <Link href="/boards" className={cn("flex items-center gap-2 px-2.5 py-2 rounded-full text-[13px] font-medium", pathname === "/boards" ? "bg-[#0A0A0A] text-white" : "text-[#0A0A0A] hover:bg-[#0A0A0A]/5")}>
            <LayoutDashboard className="h-4 w-4" /> Boards
          </Link>
          <div className="flex items-center gap-2 px-2.5 py-2 rounded-full text-[13px] text-[#6B6B6B]"><Layers className="h-4 w-4" /> Templates</div>
          <Link href={workspaces[0] ? `/w/${workspaces[0].id}` : "/boards"} className={cn("flex items-center gap-2 px-2.5 py-2 rounded-full text-[13px]", pathname?.startsWith("/w/") ? "bg-[#0A0A0A] text-white" : "text-[#6B6B6B] hover:bg-[#0A0A0A]/5 hover:text-[#0A0A0A]")}><Settings className="h-4 w-4" /> Workspace settings</Link>
        </div>

        <div>
          <div className="px-2.5 font-mono text-[10px] tracking-[0.14em] text-[#8A8A8A]">WORKSPACES</div>
          <div className="mt-2 space-y-3">
            {workspaces.map((ws) => (
              <div key={ws.id} className="px-1">
                <div className="flex items-center gap-2 px-1.5 group/ws">
                  <span className="h-6 w-6 rounded-lg bg-[#0A0A0A] flex items-center justify-center text-white text-[11px] font-medium">{ws.name[0]?.toUpperCase()}</span>
                  <span className="text-[13px] font-medium truncate flex-1">{ws.name}</span>
                  <Link href={`/w/${ws.id}`} title="Workspace settings" className={cn("h-6 w-6 grid place-items-center rounded-full hover:bg-black/10 shrink-0", pathname === `/w/${ws.id}` ? "bg-[#0A0A0A] text-white" : "text-[#8A8A8A]")}><Settings className="h-3.5 w-3.5" /></Link>
                </div>
                <div className="mt-2 space-y-1 ml-1">
                  {(() => { const wsBoards = boards.filter((b: any) => (b as any).workspaceId === ws.id && !(b as any).isArchived); return wsBoards.length ? wsBoards.map((b) => (
                    <Link key={b.id} href={`/b/${b.id}`} className={cn("flex items-center gap-2 px-2 py-1.5 rounded-full text-[13px]", pathname === `/b/${b.id}` ? "bg-[#0A0A0A] text-white" : "hover:bg-[#0A0A0A]/5 text-[#0A0A0A]")}>
                      <span className="h-5 w-7 rounded-full bg-[#0A0A0A] shrink-0 bg-cover bg-center border border-black/10" style={b.imageThumbUrl ? { backgroundImage: `url(${b.imageThumbUrl})` } : {}} />
                      <span className="truncate">{b.title}</span>
                    </Link>
                  )) : <p className="text-[12px] text-[#8A8A8A] px-2 py-1">Belum ada board</p>; })()}
                </div>
              </div>
            ))}
            {workspaces.length === 0 && <p className="text-[12px] text-[#8A8A8A] px-2.5">Belum ada workspace</p>}
          </div>
        </div>
      </nav>
      <div className="p-3 border-t border-[#0A0A0A]/10 font-mono text-[11px] tracking-[0.06em] text-[#8A8A8A]">© 2026 KANBAN</div>
    </aside>
  );
}
