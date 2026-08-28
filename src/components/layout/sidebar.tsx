"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { useBoardStore } from "@/store/board-store";
import { LayoutDashboard, Trello, Settings, ChevronsLeft, ChevronsRight, Layers } from "lucide-react";

export function Sidebar({ workspaces, boards }: { workspaces: { id: string; name: string }[]; boards: { id: string; title: string; imageThumbUrl: string | null }[] }) {
  const pathname = usePathname();
  const { isSidebarCollapsed, toggleSidebar } = useBoardStore();

  if (isSidebarCollapsed) {
    return (
      <aside className="w-[56px] shrink-0 bg-[#026aa7] text-white flex flex-col items-center py-3 gap-3 border-r border-white/10">
        <button onClick={toggleSidebar} className="p-2 rounded-md hover:bg-white/20"><ChevronsRight className="h-5 w-5" /></button>
        <Link href="/boards" className={cn("p-2 rounded-md hover:bg-white/20", pathname === "/boards" && "bg-white/20")}><LayoutDashboard className="h-5 w-5" /></Link>
        <Link href="/boards" className="p-2 rounded-md hover:bg-white/20"><Trello className="h-5 w-5" /></Link>
      </aside>
    );
  }

  return (
    <aside className="w-[260px] shrink-0 bg-[#f8f9fb] border-r border-[#dfe1e6] flex flex-col">
      <div className="h-14 flex items-center justify-between px-3 border-b border-[#dfe1e6]">
        <Link href="/boards" className="flex items-center gap-2 font-bold text-[#172b4d]"><div className="bg-[#0079bf] p-1.5 rounded-md"><Trello className="h-4 w-4 text-white" /></div>Trello</Link>
        <button onClick={toggleSidebar} className="p-1.5 rounded-md hover:bg-black/5"><ChevronsLeft className="h-4 w-4 text-[#44546f]" /></button>
      </div>
      <nav className="p-2 space-y-4 overflow-auto flex-1 trello-scrollbar">
        <div className="space-y-1">
          <Link href="/boards" className={cn("flex items-center gap-2 px-2 py-1.5 rounded-md text-sm", pathname === "/boards" ? "bg-[#e9f2ff] text-[#0c66e4] font-medium" : "text-[#172b4d] hover:bg-black/5")}>
            <LayoutDashboard className="h-4 w-4" /> Boards
          </Link>
          <div className="flex items-center gap-2 px-2 py-1.5 rounded-md text-sm text-[#172b4d] hover:bg-black/5 cursor-pointer">
            <Layers className="h-4 w-4" /> Templates
          </div>
          <div className="flex items-center gap-2 px-2 py-1.5 rounded-md text-sm text-[#172b4d] hover:bg-black/5 cursor-pointer">
            <Settings className="h-4 w-4" /> Settings
          </div>
        </div>
        <div>
          <div className="flex items-center justify-between px-2 py-1">
            <span className="text-xs font-semibold text-[#44546f]">Workspaces</span>
          </div>
          <div className="space-y-3 mt-1">
            {workspaces.map((ws) => (
              <div key={ws.id} className="px-2">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#172b4d]">
                  <span className="h-6 w-6 rounded bg-gradient-to-br from-[#0079bf] to-[#00b8d9] flex items-center justify-center text-white text-xs font-bold">{ws.name[0]?.toUpperCase()}</span>
                  <span className="truncate">{ws.name}</span>
                </div>
                <div className="mt-1 space-y-0.5 ml-8">
                  {boards.map((b) => (
                    <Link key={b.id} href={`/b/${b.id}`} className={cn("flex items-center gap-2 px-2 py-1 rounded-md text-sm hover:bg-black/5", pathname === `/b/${b.id}` && "bg-[#e9f2ff] text-[#0c66e4]")}>
                      <span className="h-5 w-7 rounded-sm bg-[#0079bf] shrink-0 bg-cover bg-center" style={b.imageThumbUrl ? { backgroundImage: `url(${b.imageThumbUrl})` } : {}} />
                      <span className="truncate">{b.title}</span>
                    </Link>
                  ))}
                  {boards.length === 0 && <p className="text-xs text-[#626f86] px-2 py-1">No boards</p>}
                </div>
              </div>
            ))}
            {workspaces.length === 0 && <p className="text-xs text-[#626f86] px-2">No workspace yet</p>}
          </div>
        </div>
      </nav>
      <div className="p-3 border-t border-[#dfe1e6] text-xs text-[#626f86]">© 2026 Trello Clone • 1:1</div>
    </aside>
  );
}
