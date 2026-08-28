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

  return (
    <div className="max-w-[1060px] mx-auto p-6 md:p-8 space-y-8 bg-[#FCFCF9]">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-[28px] leading-none tracking-[-0.02em]">Papan</h1>
          <p className="mt-1.5 text-[13px] leading-5 text-[#6B6B6B]">Workspace → Papan → Daftar → Kartu. Semua keliatan.</p>
        </div>
        <WorkspaceCreate />
      </div>

      {myWorkspaces.length === 0 && (
        <div className="rounded-2xl border border-[#0A0A0A]/10 bg-white p-8 text-center">
          <p className="font-display text-[18px]">Belum ada workspace</p>
          <p className="text-[13px] text-[#6B6B6B] mt-1">Buat workspace untuk mulai membuat papan</p>
        </div>
      )}

      {myWorkspaces.map((ws) => {
        const wsBoards = allBoards.filter(b => b.workspaceId === ws.id);
        return (
          <div key={ws.id} className="space-y-3">
            <div className="flex items-center gap-3">
              <span className="h-8 w-8 rounded-xl bg-[#0A0A0A] flex items-center justify-center text-white font-mono text-[12px]">{ws.name[0]?.toUpperCase()}</span>
              <h2 className="font-medium text-[15px]">{ws.name}</h2>
              <span className="rounded-full bg-[#0A0A0A] text-white font-mono text-[11px] px-2 py-0.5">{wsBoards.length} papan</span>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
              {wsBoards.map((b) => (
                <Link key={b.id} href={`/b/${b.id}`} className="h-[110px] rounded-2xl p-4 text-white font-medium shadow-sm relative overflow-hidden group border border-black/10">
                  {b.imageThumbUrl ? (
                    <><img src={b.imageThumbUrl} alt="" className="absolute inset-0 w-full h-full object-cover" /><div className="absolute inset-0 bg-black/35 group-hover:bg-black/25 transition" /></>
                  ) : (
                    <div className="absolute inset-0 bg-[#0A0A0A]" />
                  )}
                  <span className="relative line-clamp-2 text-[14px] leading-5">{b.title}</span>
                  <span className="absolute bottom-3 right-3 h-6 w-6 rounded-full bg-white/15 backdrop-blur grid place-items-center text-[10px]">↗</span>
                </Link>
              ))}
              <div className="h-[110px] rounded-2xl border-2 border-dashed border-[#0A0A0A]/15 bg-white flex items-center justify-center p-3">
                <BoardCreate workspaces={myWorkspaces} defaultWorkspaceId={ws.id} />
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
