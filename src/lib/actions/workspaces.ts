"use server";
import { db } from "@/db";
import { workspaces, workspaceMembers } from "@/db/schema";
import { requireUser } from "@/lib/auth-helpers";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { workspaceNameSchema, workspaceDescSchema, emailSchema } from "@/lib/validators";
import { requireWorkspaceAccess } from "@/lib/access";

export async function createWorkspace(formData: FormData) {
  const user = await requireUser();
  const rawName = String(formData.get("name") || "");
  const rawDesc = String(formData.get("description") || "");
  const name = workspaceNameSchema.parse(rawName);
  const description = workspaceDescSchema.parse(rawDesc) || "";
  const [ws] = await db.insert(workspaces).values({ name, description: description || null, ownerId: user.id }).returning();
  await db.insert(workspaceMembers).values({ workspaceId: ws.id, userId: user.id, role: "admin" });
  revalidatePath("/boards");
  return ws;
}

export async function getWorkspaces() {
  const user = await requireUser();
  // workspaces where user is member or owner
  const rows = await db.select().from(workspaces);
  // simple: return all for demo, filter by owner in real app
  // for 1:1 Trello, fetch where user is owner or member
  const memberRows = await db.select().from(workspaceMembers);
  const allowedIds = new Set(memberRows.filter(m => m.userId === user.id).map(m => m.workspaceId));
  return rows.filter(r => r.ownerId === user.id || allowedIds.has(r.id));
}
