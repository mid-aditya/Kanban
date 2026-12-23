import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { workspaces, workspaceMembers, boards, boardMembers } from "@/db/schema";
import { Sidebar } from "@/components/layout/sidebar";
import { Topbar } from "@/components/layout/topbar";
import { CommandPalette } from "@/components/layout/command-palette";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await getServerSession(authOptions);
  if (!session?.user) redirect("/login");

  const userId = (session.user as any).id as string;

  const [allWorkspaces, members, allBoards, bMembers] = await Promise.all([
    db.select().from(workspaces),
    db.select().from(workspaceMembers),
    db.select().from(boards),
    db.select().from(boardMembers),
  ]);

  const allowedWsIds = new Set(members.filter((m) => m.userId === userId).map((m) => m.workspaceId));
  const myWorkspaces = allWorkspaces.filter((w) => w.ownerId === userId || allowedWsIds.has(w.id));
  const myWsIdSet = new Set(myWorkspaces.map((w) => w.id));
  const directBoardIds = new Set(bMembers.filter((m) => m.userId === userId).map((m) => m.boardId));

  const visibleBoards = allBoards.filter(
    (b) => myWsIdSet.has(b.workspaceId) || directBoardIds.has(b.id)
  );

  return (
    <div className="min-h-screen flex flex-col bg-canvas text-ink">
      <a
        href="#dashboard-main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:px-4 focus:py-2 focus:rounded-lg focus:bg-terracotta focus:text-terracotta-ink"
      >
        Lewati ke area kerja
      </a>
      <Topbar />
      <div className="flex flex-1 min-h-0 overflow-hidden">
        <Sidebar workspaces={myWorkspaces} boards={visibleBoards} />
        <main id="dashboard-main" className="flex-1 min-w-0 overflow-auto studio-scrollbar bg-canvas">
          {children}
        </main>
      </div>
      <CommandPalette workspaces={myWorkspaces} boards={visibleBoards} />
    </div>
  );
}
