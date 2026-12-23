import { db } from "@/db";
import { boards, workspaces, workspaceMembers, boardMembers } from "@/db/schema";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import { WorkspaceCreate } from "@/components/boards/workspace-create";
import { BoardCreate } from "@/components/boards/board-create";
import { WorkspaceInviteButton } from "@/components/boards/workspace-invite-button";
import { Archive, Star, Layers, Settings } from "lucide-react";
import { BoardsActions } from "@/components/boards/boards-actions";

export const dynamic = "force-dynamic";

export default async function BoardsPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) redirect("/login");
  const userId = (session.user as any).id as string;

  const [allWs, members, allBoards, bMembers] = await Promise.all([
    db.select().from(workspaces),
    db.select().from(workspaceMembers),
    db.select().from(boards),
    db.select().from(boardMembers),
  ]);

  const allowedWs = new Set(members.filter((m) => m.userId === userId).map((m) => m.workspaceId));
  const myWorkspaces = allWs.filter((w) => w.ownerId === userId || allowedWs.has(w.id));
  const myWsIds = new Set(myWorkspaces.map((w) => w.id));
  const directBoardIds = new Set(bMembers.filter((m) => m.userId === userId).map((m) => m.boardId));

  const visibleBoards = allBoards.filter((b) => myWsIds.has(b.workspaceId) || directBoardIds.has(b.id));
  const starred = visibleBoards.filter((b) => b.isStarred && !b.isArchived);
  const archived = visibleBoards.filter((b) => b.isArchived);

  return (
    <div className="max-w-[1120px] mx-auto p-4 sm:p-6 md:p-8 space-y-10">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border-subtle pb-5">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl leading-none text-ink">Papan Kerja</h1>
          <p className="mt-2 text-sm text-ink-muted">
            Kelola workspace, buka papan aktif, atau mulai dari template siap pakai.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/templates"
            className="inline-flex items-center gap-2 min-h-[40px] px-3.5 rounded-lg border border-border-strong/50 bg-surface text-sm font-medium text-ink hover:bg-recessed transition-colors"
          >
            <Layers className="h-4 w-4" aria-hidden="true" />
            <span>Template</span>
          </Link>
          <WorkspaceCreate />
        </div>
      </div>

      {starred.length > 0 && (
        <section aria-labelledby="heading-starred" className="space-y-3">
          <h2
            id="heading-starred"
            className="font-mono text-xs uppercase tracking-[0.12em] text-ink-muted flex items-center gap-2"
          >
            <Star className="h-3.5 w-3.5 fill-terracotta text-terracotta" aria-hidden="true" />
            <span>Berbintang</span>
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
            {starred.map((b) => (
              <BoardTile key={b.id} board={b} />
            ))}
          </div>
        </section>
      )}

      {myWorkspaces.length === 0 && (
        <div className="rounded-xl border border-border-subtle bg-surface p-8 text-center space-y-3">
          <h2 className="font-display text-2xl text-ink">Belum ada workspace</h2>
          <p className="text-sm text-ink-muted max-w-md mx-auto">
            Workspace mengelompokkan papan berdasarkan tim, klien, atau proyek. Buat workspace pertamamu untuk mulai menyusun papan.
          </p>
          <div className="pt-2 flex justify-center">
            <WorkspaceCreate />
          </div>
        </div>
      )}

      {myWorkspaces.map((ws) => {
        const wsBoards = visibleBoards.filter((b) => b.workspaceId === ws.id && !b.isArchived);
        return (
          <section key={ws.id} aria-labelledby={`ws-${ws.id}`} className="space-y-3.5">
            <div className="flex flex-wrap items-center gap-2.5 justify-between">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="h-8 w-8 rounded-lg bg-ink text-canvas flex items-center justify-center font-mono text-xs font-medium shrink-0">
                  {ws.name[0]?.toUpperCase()}
                </span>
                <div className="min-w-0">
                  <h2 id={`ws-${ws.id}`} className="font-semibold text-base text-ink truncate">
                    {ws.name}
                  </h2>
                </div>
                <span className="font-mono text-[11px] tabular-nums px-2 py-0.5 rounded-md bg-recessed text-ink-muted">
                  {wsBoards.length} papan
                </span>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <WorkspaceInviteButton workspaceId={ws.id} />
                <Link
                  href={`/w/${ws.id}/settings`}
                  className="inline-flex items-center gap-1.5 min-h-[36px] px-3 rounded-lg border border-border-subtle bg-surface text-xs font-medium text-ink-muted hover:text-ink hover:bg-recessed"
                >
                  <Settings className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Pengaturan</span>
                </Link>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
              {wsBoards.map((b) => (
                <BoardTile key={b.id} board={b} />
              ))}
              <BoardCreate workspaces={myWorkspaces} defaultWorkspaceId={ws.id} />
            </div>
          </section>
        );
      })}

      {archived.length > 0 && (
        <section aria-labelledby="heading-archived" className="space-y-3 pt-4 border-t border-border-subtle">
          <h2
            id="heading-archived"
            className="font-mono text-xs uppercase tracking-[0.12em] text-ink-muted flex items-center gap-2"
          >
            <Archive className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Arsip ({archived.length})</span>
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
            {archived.map((b) => (
              <BoardTile key={b.id} board={b} archived />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function BoardTile({ board, archived }: { board: any; archived?: boolean }) {
  return (
    <div className="h-[124px] rounded-xl p-4 text-white relative overflow-hidden group border border-border-subtle flex flex-col justify-between bg-[#1E1C1A]">
      <Link
        href={`/b/${board.id}`}
        aria-label={`Buka papan ${board.title}`}
        className="absolute inset-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-terracotta"
      >
        {board.imageThumbUrl ? (
          <>
            <img
              src={board.imageThumbUrl}
              alt=""
              width={400}
              height={240}
              className="absolute inset-0 w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/45 to-black/30 group-hover:from-black/75 transition-colors" />
          </>
        ) : (
          <div
            className="absolute inset-0"
            style={{ backgroundColor: board.backgroundColor || "#2C3E35" }}
          />
        )}
      </Link>

      <div className="relative z-10 flex items-start justify-between gap-2 pointer-events-none">
        <span className="font-semibold text-[15px] leading-snug line-clamp-2 drop-shadow-sm">
          {board.title}
        </span>
      </div>

      <div className="relative z-10 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 pointer-events-none">
          {board.isStarred && (
            <span className="inline-flex items-center gap-1 text-[11px] font-mono bg-black/45 px-1.5 py-0.5 rounded">
              <Star className="h-3 w-3 fill-[#E06D4C] text-[#E06D4C]" aria-hidden="true" />
            </span>
          )}
          {archived && (
            <span className="text-[11px] font-mono bg-black/55 px-2 py-0.5 rounded">Arsip</span>
          )}
          {board.visibility === "public" && (
            <span className="text-[11px] font-mono bg-black/45 px-2 py-0.5 rounded">Publik</span>
          )}
        </div>

        <div className="sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100 transition-opacity">
          <BoardsActions boardId={board.id} isStarred={board.isStarred} isArchived={board.isArchived} />
        </div>
      </div>
    </div>
  );
}
