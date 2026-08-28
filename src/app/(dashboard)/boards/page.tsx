import { db } from "@/db";
import { boards, workspaces, workspaceMembers } from "@/db/schema";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import Link from "next/link";
import { WorkspaceCreate } from "@/components/boards/workspace-create";
import { BoardCreate } from "@/components/boards/board-create";

export default async function BoardsPage() {
  const session = await getServerSession(authOptions);
  const userId = (session?.user as any)?.id as string;

  const allWs = await db.select().from(workspaces);
  const members = await db.select().from(workspaceMembers);
  const allowed = new Set(members.filter(m => m.userId === userId).map(m => m.workspaceId));
  const myWorkspaces = allWs.filter(w => w.ownerId === userId || allowed.has(w.id));

  const allBoards = await db.select().from(boards);

  // boards grouped by workspace, plus starred/recent
  return (
    <div className="max-w-[1000px] mx-auto p-6 space-y-8">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#172b4d]">Boards</h1>
          <p className="text-sm text-[#44546f]">Kelola workspace & board seperti Trello</p>
        </div>
        <WorkspaceCreate />
      </div>

      {myWorkspaces.length === 0 && (
        <div className="bg-white rounded-lg border p-8 text-center">
          <p className="font-medium text-[#172b4d]">Belum ada workspace</p>
          <p className="text-sm text-[#626f86] mt-1">Buat workspace untuk mulai membuat board</p>
        </div>
      )}

      {myWorkspaces.map((ws) => {
        const wsBoards = allBoards.filter(b => b.workspaceId === ws.id);
        return (
          <div key={ws.id} className="space-y-3">
            <div className="flex items-center gap-2">
              <span className="h-8 w-8 rounded bg-gradient-to-br from-[#0079bf] to-[#00b8d9] flex items-center justify-center text-white font-bold text-sm">{ws.name[0]?.toUpperCase()}</span>
              <h2 className="font-bold text-[#172b4d]">{ws.name}</h2>
              <span className="text-xs text-[#626f86]">{wsBoards.length} boards</span>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
              {wsBoards.map((b) => (
                <Link key={b.id} href={`/b/${b.id}`} className="h-[96px] rounded-lg p-3 text-white font-semibold shadow-sm relative overflow-hidden group hover:brightness-110 transition">
                  {b.imageThumbUrl ? (
                    <><img src={b.imageThumbUrl} alt="" className="absolute inset-0 w-full h-full object-cover" /><div className="absolute inset-0 bg-black/30" /></>
                  ) : (
                    <div className="absolute inset-0 bg-[#0079bf]" />
                  )}
                  <span className="relative line-clamp-2">{b.title}</span>
                </Link>
              ))}
              <div className="h-[96px] rounded-lg border-2 border-dashed border-[#dfe1e6] bg-white/60 flex items-center justify-center p-2">
                <BoardCreate workspaces={myWorkspaces} defaultWorkspaceId={ws.id} />
              </div>
            </div>
          </div>
        );
      })}

      {myWorkspaces.length > 0 && allBoards.length === 0 && (
        <div className="text-sm text-[#626f86]">Belum ada board — klik Create board di atas</div>
      )}
    </div>
  );
}
