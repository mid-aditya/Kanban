import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { workspaces, workspaceMembers, boards } from "@/db/schema";

export const dynamic = "force-dynamic";
import { Sidebar } from "@/components/layout/sidebar";
import { Topbar } from "@/components/layout/topbar";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await getServerSession(authOptions);
  if (!session?.user) redirect("/login");

  const userId = (session.user as any).id as string;

  // Workspaces where user is owner or member
  const allWorkspaces = await db.select().from(workspaces);
  const members = await db.select().from(workspaceMembers);
  const allowed = new Set(members.filter(m => m.userId === userId).map(m => m.workspaceId));
  const myWorkspaces = allWorkspaces.filter(w => w.ownerId === userId || allowed.has(w.id));

  const allBoards = await db.select().from(boards);

  return (
    <div className="min-h-screen flex flex-col bg-[#FCFCF9]">
      <Topbar />
      <div className="flex flex-1 overflow-hidden">
        <Sidebar workspaces={myWorkspaces} boards={allBoards} />
        <main className="flex-1 overflow-auto trello-scrollbar bg-[#FCFCF9]">
          {children}
        </main>
      </div>
    </div>
  );
}
