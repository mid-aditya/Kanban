import { db } from "@/db";
import { boards, workspaces, workspaceMembers } from "@/db/schema";

export const dynamic = "force-dynamic";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import Link from "next/link";
import { WorkspaceCreate } from "@/components/boards/workspace-create";
import { BoardCreate } from "@/components/boards/board-create";
import { WorkspaceInviteButton } from "@/components/boards/workspace-invite-button";
import { Archive, Star } from "lucide-react";
import { BoardsActions } from "@/components/boards/boards-actions";

export default async function BoardsPage() {
  const session = await getServerSession(authOptions);
  const userId = (session?.user as any)?.id as string;

  const allWs = await db.select().from(workspaces);
  const members = await db.select().from(workspaceMembers);
  const allowed = new Set(members.filter((m) => m.userId === userId).map((m) => m.workspaceId));
  const myWorkspaces = allWs.filter((w) => w.ownerId === userId || allowed.has(w.id));
  const allBoards = await db.select().from(boards);

  const starred = allBoards.filter((b) => b.isStarred && !b.isArchived);
  const archived = allBoards.filter((b) => b.isArchived);

  return (
    <div className="max-w-[1060px] mx-auto p-6 md:p-8 space-y-8 bg-[#FCFCF9]">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-[28px] leading-none tracking-[-0.02em]">Papan</h1>
          <p className="mt-1.5 text-[13px] leading-5 text-[#6B6B6B]">Workspace → Papan → Daftar → Kartu. Semua keliatan.</p>
        </div>
        <WorkspaceCreate />
      </div>

      {starred.length > 0 && (
        <div className="space-y-3">
          <h2 className="font-mono text-[11px] tracking-[0.14em] text-[#8A8A8A] flex items-center gap-2"><Star className="h-3.5 w-3.5 fill-[#E8B44A] text-[#E8B44A]" /> BERBINTANG</h2>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
            {starred.map((b) => (
              <BoardTile key={b.id} board={b} />
            ))}
          </div>
        </div>
      )}

      {myWorkspaces.length === 0 && (
        <div className="rounded-2xl border border-[#0A0A0A]/10 bg-white p-8 text-center">
          <p className="font-display text-[18px]">Belum ada workspace</p>
          <p className="text-[13px] text-[#6B6B6B] mt-1">Buat workspace untuk mulai membuat papan</p>
        </div>
      )}

      {myWorkspaces.map((ws) => {
        const wsBoards = allBoards.filter((b) => b.workspaceId === ws.id && !b.isArchived);
        return (
          <div key={ws.id} className="space-y-3">
            <div className="flex items-center gap-3 flex-wrap">
              <span className="h-8 w-8 rounded-xl bg-[#0A0A0A] flex items-center justify-center text-white font-mono text-[12px]">{ws.name[0]?.toUpperCase()}</span>
              <h2 className="font-medium text-[15px]">{ws.name}</h2>
              <span className="rounded-full bg-[#0A0A0A] text-white font-mono text-[11px] px-2 py-0.5">{wsBoards.length} papan</span>
              <span className="ml-auto"><InviteWorkspace workspaceId={ws.id} /></span>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
              {wsBoards.map((b) => (
                <BoardTile key={b.id} board={b} />
              ))}
              <div className="h-[110px] rounded-2xl border-2 border-dashed border-[#0A0A0A]/15 bg-white flex items-center justify-center p-3">
                <BoardCreate workspaces={myWorkspaces} defaultWorkspaceId={ws.id} />
              </div>
            </div>
          </div>
        );
      })}

      {archived.length > 0 && (
        <div className="space-y-3">
          <h2 className="font-mono text-[11px] tracking-[0.14em] text-[#8A8A8A] flex items-center gap-2"><Archive className="h-3.5 w-3.5" /> ARSIP</h2>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
            {archived.map((b) => (
              <BoardTile key={b.id} board={b} archived />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function BoardTile({ board, archived }: { board: any; archived?: boolean }) {
  return (
    <div className="h-[110px] rounded-2xl p-4 text-white font-medium shadow-sm relative overflow-hidden group border border-black/10 flex flex-col justify-between">
      <Link href={`/b/${board.id}`} className="absolute inset-0">
        {board.imageThumbUrl ? (
          <>
            <img src={board.imageThumbUrl} alt="" className="absolute inset-0 w-full h-full object-cover" />
            <div className="absolute inset-0 bg-black/35 group-hover:bg-black/25 transition" />
          </>
        ) : (
          <div className="absolute inset-0 bg-[#0A0A0A]" />
        )}
      </Link>
      <span className="relative line-clamp-2 text-[14px] leading-5 pointer-events-none">{board.title}</span>
      <div className="relative flex items-center gap-1.5 justify-between">
        <span className="flex items-center gap-1">
          {board.isStarred && <Star className="h-3.5 w-3.5 fill-[#E8B44A] text-[#E8B44A]" />}
          {archived && <span className="text-[11px] bg-white/20 px-1.5 py-0.5 rounded-full">Arsip</span>}
        </span>
        <span className="h-6 w-6 rounded-full bg-white/15 backdrop-blur grid place-items-center text-[10px]">↗</span>
      </div>
      <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition flex gap-1">
        <BoardsActions boardId={board.id} isStarred={board.isStarred} isArchived={board.isArchived} />
      </div>
    </div>
  );
}

function InviteWorkspace({ workspaceId }: { workspaceId: string }) {
  return <WorkspaceInviteButton workspaceId={workspaceId} />;
}
