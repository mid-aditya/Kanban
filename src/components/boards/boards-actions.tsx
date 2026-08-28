"use client";
import { useRouter } from "next/navigation";
import { Star, Copy, Archive, Trash2 } from "lucide-react";
import { toggleStarBoard, copyBoard, archiveBoard, deleteBoard } from "@/lib/actions/boards";

export function BoardsActions({ boardId, isStarred, isArchived }: { boardId: string; isStarred: boolean; isArchived: boolean }) {
  const router = useRouter();
  return (
    <div className="flex gap-1" onClick={(e) => e.stopPropagation()}>
      <button
        onClick={async (e) => { e.preventDefault(); await toggleStarBoard(boardId); router.refresh(); }}
        className="h-7 w-7 grid place-items-center rounded-full bg-white text-[#0A0A0A] hover:bg-white/90"
        title={isStarred ? "Hapus bintang" : "Bintang"}
      >
        <Star className={`h-3.5 w-3.5 ${isStarred ? "fill-[#E8B44A] text-[#E8B44A]" : ""}`} />
      </button>
      <button
        onClick={async (e) => { e.preventDefault(); await copyBoard(boardId); router.refresh(); }}
        className="h-7 w-7 grid place-items-center rounded-full bg-white text-[#0A0A0A] hover:bg-white/90"
        title="Salin papan"
      >
        <Copy className="h-3.5 w-3.5" />
      </button>
      <button
        onClick={async (e) => { e.preventDefault(); await archiveBoard(boardId, !isArchived); router.refresh(); }}
        className="h-7 w-7 grid place-items-center rounded-full bg-white text-[#0A0A0A] hover:bg-white/90"
        title={isArchived ? "Buka arsip" : "Arsipkan"}
      >
        <Archive className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
