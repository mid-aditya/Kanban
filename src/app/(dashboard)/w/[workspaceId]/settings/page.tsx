import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect, notFound } from "next/navigation";
import { db } from "@/db";
import { workspaces, workspaceMembers, users, boards } from "@/db/schema";
import { eq, inArray } from "drizzle-orm";
import { hasWorkspaceAccess } from "@/lib/access";
import { WorkspaceSettingsClient } from "./settings-client";

export const dynamic = "force-dynamic";

export default async function WorkspaceSettingsPage({ params }: { params: Promise<{ workspaceId: string }> }) {
  const { workspaceId } = await params;
  const session = await getServerSession(authOptions);
  if (!session?.user) redirect("/login");
  const userId = (session.user as any).id as string;

  const [ws] = await db.select().from(workspaces).where(eq(workspaces.id, workspaceId)).limit(1);
  if (!ws) notFound();

  const ok = await hasWorkspaceAccess(userId, workspaceId);
  if (!ok) notFound();

  const memberRows = await db.select().from(workspaceMembers).where(eq(workspaceMembers.workspaceId, workspaceId));
  const userIds = memberRows.map((m) => m.userId);
  const memberUsers = userIds.length ? await db.select().from(users).where(inArray(users.id, userIds)) : [];
  const userById = new Map(memberUsers.map((u) => [u.id, u]));
  const members = memberRows.map((m) => ({ ...m, user: userById.get(m.userId) ?? null }));
  const [owner] = await db.select().from(users).where(eq(users.id, ws.ownerId)).limit(1);
  const wsBoards = await db.select().from(boards).where(eq(boards.workspaceId, workspaceId));

  return (
    <WorkspaceSettingsClient
      workspace={{ id: ws.id, name: ws.name, description: ws.description, ownerId: ws.ownerId }}
      members={members as any}
      owner={owner as any}
      boards={wsBoards as any}
      currentUserId={userId}
    />
  );
}
