"use server";
import { db } from "@/db";
import { workspaces, workspaceMembers } from "@/db/schema";
import { requireUser } from "@/lib/auth-helpers";
import { eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { workspaceNameSchema, workspaceDescSchema, emailSchema, idSchema } from "@/lib/validators";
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

export async function updateWorkspace(workspaceId: string, data: { name: string; description?: string }) {
  const user = await requireUser();
  idSchema.parse(workspaceId);
  await requireWorkspaceAccess(workspaceId, user.id);
  const cleanName = workspaceNameSchema.parse(data.name);
  const cleanDesc = workspaceDescSchema.parse(data.description ?? "") ?? "";
  await db.update(workspaces).set({ name: cleanName, description: cleanDesc || null }).where(eq(workspaces.id, workspaceId));
  revalidatePath("/boards");
  revalidatePath(`/w/${workspaceId}/settings`);
}

export async function removeWorkspaceMember(workspaceId: string, userIdToRemove: string) {
  const user = await requireUser();
  idSchema.parse(workspaceId);
  idSchema.parse(userIdToRemove);
  await requireWorkspaceAccess(workspaceId, user.id);
  const [ws] = await db.select().from(workspaces).where(eq(workspaces.id, workspaceId)).limit(1);
  if (!ws) throw new Error("Workspace tidak ditemukan");
  if (userIdToRemove === ws.ownerId) throw new Error("Tidak bisa menghapus owner workspace");
  const isOwner = ws.ownerId === user.id;
  const isSelf = userIdToRemove === user.id;
  if (!isOwner && !isSelf) throw new Error("Hanya owner atau diri sendiri yang bisa menghapus anggota");
  await db.execute(sql`DELETE FROM "workspace_member" WHERE "workspace_id" = ${workspaceId} AND "user_id" = ${userIdToRemove}`);
  revalidatePath("/boards");
  revalidatePath(`/w/${workspaceId}/settings`);
}

export async function deleteWorkspace(workspaceId: string) {
  const user = await requireUser();
  idSchema.parse(workspaceId);
  await requireWorkspaceAccess(workspaceId, user.id);
  const [ws] = await db.select().from(workspaces).where(eq(workspaces.id, workspaceId)).limit(1);
  if (!ws) throw new Error("Workspace tidak ditemukan");
  if (ws.ownerId !== user.id) throw new Error("Hanya owner yang bisa menghapus workspace");
  await db.delete(workspaces).where(eq(workspaces.id, workspaceId));
  revalidatePath("/boards");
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
