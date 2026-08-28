"use client";
import { useEffect, useState } from "react";
import { Search, LogOut, X, LayoutDashboard, FileText } from "lucide-react";
import { signOut, useSession } from "next-auth/react";
import Link from "next/link";
import { useBoardStore } from "@/store/board-store";
import { searchCards } from "@/lib/actions/card-extras";

export function Topbar() {
  const { data: session } = useSession();
  const { filterKeyword, setFilterKeyword } = useBoardStore();
  const [globalResults, setGlobalResults] = useState<any[]>([]);
  const [showResults, setShowResults] = useState(false);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    if (!filterKeyword.trim() || filterKeyword.trim().length < 2) {
      setGlobalResults([]);
      setShowResults(false);
      return;
    }
    const t = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await searchCards(filterKeyword.trim());
        setGlobalResults(res);
        setShowResults(true);
      } catch {
        setGlobalResults([]);
      } finally {
        setSearching(false);
      }
    }, 350);
    return () => clearTimeout(t);
  }, [filterKeyword]);

  return (
    <header className="h-[56px] bg-[#0A0A0A] text-white flex items-center gap-3 px-4 shrink-0 relative z-30">
      <Link href="/boards" className="flex items-center gap-2 shrink-0">
        <div className="h-7 w-7 rounded-lg bg-white flex items-center justify-center">
          <div className="grid grid-cols-2 gap-[2px]">
            <span className="h-[8px] w-[8px] rounded-[2px] bg-[#E8B44A]" />
            <span className="h-[8px] w-[8px] rounded-[2px] bg-[#0A0A0A]" />
            <span className="h-[8px] w-[8px] rounded-[2px] bg-[#0A0A0A]/20" />
            <span className="h-[8px] w-[8px] rounded-[2px] bg-[#D96B4C]" />
          </div>
        </div>
        <span className="font-mono text-[11px] tracking-[0.18em] font-medium">KANBAN</span>
      </Link>

      <div className="flex items-center gap-2 flex-1 max-w-lg ml-2 relative">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-white/50" />
          <input
            placeholder="Cari kartu, papan..."
            value={filterKeyword}
            onChange={(e) => setFilterKeyword(e.target.value)}
            onFocus={() => { if (globalResults.length) setShowResults(true); }}
            onBlur={() => setTimeout(() => setShowResults(false), 200)}
            className="w-full h-9 pl-9 pr-9 rounded-full bg-white/10 placeholder:text-white/50 text-[13px] text-white border border-white/10 focus:bg-white focus:text-[#0A0A0A] focus:placeholder:text-[#8A8A8A] outline-none"
          />
          {filterKeyword && (
            <button onClick={() => setFilterKeyword("")} className="absolute right-2 top-1/2 -translate-y-1/2 h-6 w-6 grid place-items-center rounded-full bg-white/10 hover:bg-white/20">
              <X className="h-3 w-3 text-white/70" />
            </button>
          )}
        </div>
        {showResults && (
          <div className="absolute top-[44px] left-0 right-0 bg-white rounded-2xl shadow-2xl border border-black/10 overflow-hidden text-[#0A0A0A] max-h-[380px] overflow-auto">
            <div className="px-3 py-2 border-b border-black/5 flex items-center justify-between">
              <span className="text-xs font-medium text-[#6B6B6B]">{searching ? "Mencari..." : globalResults.length ? `${globalResults.length} kartu ditemukan` : "Tidak ada hasil"}</span>
              <button onClick={() => setShowResults(false)} className="h-6 w-6 grid place-items-center rounded-full hover:bg-black/5"><X className="h-3.5 w-3.5" /></button>
            </div>
            {globalResults.length > 0 ? (
              <div className="py-1">
                {globalResults.map((c: any) => (
                  <div key={c.id} className="px-3 py-2 hover:bg-[#FCFCF9] flex items-start gap-2">
                    <FileText className="h-4 w-4 text-[#6B6B6B] mt-0.5 shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-[13px] font-medium truncate">{c.title}</p>
                      {c.description && <p className="text-xs text-[#6B6B6B] truncate">{c.description}</p>}
                    </div>
                    <span className="text-[11px] font-mono text-[#8A8A8A] shrink-0">{c.isCompleted ? "Selesai" : c.dueDate ? new Date(c.dueDate).toLocaleDateString("id-ID") : ""}</span>
                  </div>
                ))}
                <p className="px-3 py-2 text-[11px] text-[#8A8A8A] border-t border-black/5">Tip: buka papan untuk filter presisi by label, anggota, dan tanggal.</p>
              </div>
            ) : !searching ? (
              <p className="px-3 py-6 text-center text-sm text-[#8A8A8A]">Ketik minimal 2 huruf — cari di judul & deskripsi kartu.</p>
            ) : null}
          </div>
        )}
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <Link href="/boards" className="hidden md:inline-flex h-8 px-3 items-center gap-1.5 rounded-full bg-white/10 hover:bg-white/15 border border-white/10 text-[13px]">
          <LayoutDashboard className="h-3.5 w-3.5" /> Papan
        </Link>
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
