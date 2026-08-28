"use client";
import { Search, LogOut } from "lucide-react";
import { signOut, useSession } from "next-auth/react";
import { useBoardStore } from "@/store/board-store";

export function Topbar() {
  const { data: session } = useSession();
  const { filterKeyword, setFilterKeyword } = useBoardStore();

  return (
    <header className="h-[56px] bg-[#0A0A0A] text-white flex items-center gap-3 px-4 shrink-0">
      <div className="flex items-center gap-2">
        <div className="h-7 w-7 rounded-lg bg-white flex items-center justify-center">
          <div className="grid grid-cols-2 gap-[2px]">
            <span className="h-[8px] w-[8px] rounded-[2px] bg-[#E8B44A]" />
            <span className="h-[8px] w-[8px] rounded-[2px] bg-[#0A0A0A]" />
            <span className="h-[8px] w-[8px] rounded-[2px] bg-[#0A0A0A]/20" />
            <span className="h-[8px] w-[8px] rounded-[2px] bg-[#D96B4C]" />
          </div>
        </div>
        <span className="font-mono text-[11px] tracking-[0.18em] font-medium">KANBAN</span>
      </div>

      <div className="flex items-center gap-2 flex-1 max-w-lg ml-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-white/50" />
          <input
            placeholder="Cari papan, kartu..."
            value={filterKeyword}
            onChange={(e) => setFilterKeyword(e.target.value)}
            className="w-full h-9 pl-9 pr-3 rounded-full bg-white/10 placeholder:text-white/50 text-[13px] text-white border border-white/10 focus:bg-white focus:text-[#0A0A0A] focus:placeholder:text-[#8A8A8A] outline-none"
          />
        </div>
      </div>

      <div className="flex items-center gap-2">
        {session?.user && (
          <div className="flex items-center gap-2">
            <img src={session.user.image ?? `https://api.dicebear.com/7.x/initials/svg?seed=${session.user.name ?? session.user.email}`} alt="" className="h-7 w-7 rounded-full bg-white object-cover border border-white/20" />
            <span className="hidden md:inline text-[13px] font-medium max-w-[140px] truncate">{session.user.name ?? session.user.email}</span>
            <button onClick={() => signOut({ callbackUrl: "/" })} className="h-8 w-8 grid place-items-center rounded-full bg-white/10 hover:bg-white/15 border border-white/10" title="Keluar"><LogOut className="h-3.5 w-3.5" /></button>
          </div>
        )}
      </div>
    </header>
  );
}
