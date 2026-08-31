import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect, notFound } from "next/navigation";
import { db } from "@/db";
import { workspaces } from "@/db/schema";
import { eq } from "drizzle-orm";
import { hasWorkspaceAccess } from "@/lib/access";
import { getWorkspaceMembers } from "@/lib/actions/workspaces";
import { WorkspaceSettings } from "@/components/workspace/workspace-settings";

export const dynamic = "force-dynamic";

export default async function WorkspacePage({ params }: { params: Promise<{ workspaceId: string }> }) {
  const session = await getServerSession(authOptions);
  if (!session?.user) redirect("/login");
  const userId = (session.user as any).id as string;
  const { workspaceId } = await params;

  const [ws] = await db.select().from(workspaces).where(eq(workspaces.id, workspaceId)).limit(1);
  if (!ws) notFound();
  if (!(await hasWorkspaceAccess(userId, workspaceId))) notFound();

  const members = await getWorkspaceMembers(workspaceId);
  const isOwner = ws.ownerId === userId;

  return <WorkspaceSettings workspace={ws as any} members={members as any} currentUserId={userId} isOwner={isOwner} />;
}
