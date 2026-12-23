import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { workspaces, workspaceMembers } from "@/db/schema";
import { TemplatesClient } from "@/components/templates/templates-client";

export const dynamic = "force-dynamic";

export default async function TemplatesPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) redirect("/login");
  const userId = (session.user as any).id as string;

  const [allWs, members] = await Promise.all([
    db.select().from(workspaces),
    db.select().from(workspaceMembers),
  ]);
  const allowed = new Set(members.filter((m) => m.userId === userId).map((m) => m.workspaceId));
  const myWorkspaces = allWs
    .filter((w) => w.ownerId === userId || allowed.has(w.id))
    .map((w) => ({ id: w.id, name: w.name }));

  return <TemplatesClient workspaces={myWorkspaces} />;
}
