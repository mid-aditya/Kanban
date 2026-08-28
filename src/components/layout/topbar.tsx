"use client";
import { Search, Bell, HelpCircle, LogOut } from "lucide-react";
import { signOut, useSession } from "next-auth/react";
import { useBoardStore } from "@/store/board-store";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export function Topbar() {
  const { data: session } = useSession();
  const { filterKeyword, setFilterKeyword } = useBoardStore();

  return (
    <header className="h-12 bg-[#026aa7] text-white flex items-center gap-3 px-3 shrink-0 border-b border-white/10">
      <div className="flex items-center gap-2 flex-1 max-w-xl">
        <div className="relative flex-1">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-white/70" />
          <input
            placeholder="Search boards, cards..."
            value={filterKeyword}
            onChange={(e) => setFilterKeyword(e.target.value)}
            className="w-full h-8 pl-8 pr-3 rounded-md bg-white/20 placeholder:text-white/70 text-sm text-white border border-white/20 focus:bg-white focus:text-[#172b4d] focus:placeholder:text-[#626f86] outline-none"
          />
        </div>
      </div>
      <div className="flex items-center gap-1">
        <button className="p-1.5 rounded-full hover:bg-white/20"><Bell className="h-5 w-5" /></button>
        <button className="p-1.5 rounded-full hover:bg-white/20"><HelpCircle className="h-5 w-5" /></button>
        {session?.user && (
          <div className="flex items-center gap-2 ml-1">
            <img src={session.user.image ?? `https://api.dicebear.com/7.x/initials/svg?seed=${session.user.name ?? session.user.email}`} alt="" className="h-7 w-7 rounded-full bg-white object-cover" />
            <span className="hidden md:inline text-sm font-medium max-w-[120px] truncate">{session.user.name ?? session.user.email}</span>
            <button onClick={() => signOut({ callbackUrl: "/" })} className="p-1.5 rounded-md hover:bg-white/20" title="Sign out"><LogOut className="h-4 w-4" /></button>
          </div>
        )}
      </div>
    </header>
  );
}
