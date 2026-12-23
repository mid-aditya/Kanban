"use client";
import { useRouter } from "next/navigation";
import { Star, Copy, Archive } from "lucide-react";
import { toggleStarBoard, copyBoard, archiveBoard } from "@/lib/actions/boards";

export function BoardsActions({
  boardId,
  isStarred,
  isArchived,
}: {
  boardId: string;
  isStarred: boolean;
  isArchived: boolean;
}) {
  const router = useRouter();
  return (
    <div className="flex gap-1" onClick={(e) => e.stopPropagation()}>
      <button
        type="button"
        onClick={async (e) => {
          e.preventDefault();
          await toggleStarBoard(boardId);
          router.refresh();
        }}
        aria-label={isStarred ? "Hapus tanda bintang" : "Tandai bintang"}
        title={isStarred ? "Hapus bintang" : "Bintang"}
        className="h-8 w-8 grid place-items-center rounded-md bg-surface/95 text-ink hover:bg-surface border border-border-subtle"
      >
        <Star
          className={`h-3.5 w-3.5 ${isStarred ? "fill-terracotta text-terracotta" : ""}`}
          aria-hidden="true"
        />
      </button>
      <button
        type="button"
        onClick={async (e) => {
          e.preventDefault();
          await copyBoard(boardId);
          router.refresh();
        }}
        aria-label="Salin papan"
        title="Salin papan"
        className="h-8 w-8 grid place-items-center rounded-md bg-surface/95 text-ink hover:bg-surface border border-border-subtle"
      >
        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
      <button
        type="button"
        onClick={async (e) => {
          e.preventDefault();
          await archiveBoard(boardId, !isArchived);
          router.refresh();
        }}
        aria-label={isArchived ? "Buka arsip papan" : "Arsipkan papan"}
        title={isArchived ? "Buka arsip" : "Arsipkan"}
        className="h-8 w-8 grid place-items-center rounded-md bg-surface/95 text-ink hover:bg-surface border border-border-subtle"
      >
        <Archive className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
    </div>
  );
}
