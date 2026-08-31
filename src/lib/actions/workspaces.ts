"use server";
import { db } from "@/db";
import { workspaces, workspaceMembers } from "@/db/schema";
import { requireUser } from "@/lib/auth-helpers";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { workspaceNameSchema, workspaceDescSchema, workspaceUpdateSchema, emailSchema, idSchema } from "@/lib/validators";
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
  const rows = await db.select().from(workspaces);
  const memberRows = await db.select().from(workspaceMembers);
  const allowedIds = new Set(memberRows.filter(m => m.userId === user.id).map(m => m.workspaceId));
  return rows.filter(r => r.ownerId === user.id || allowedIds.has(r.id));
}

export async function updateWorkspace(workspaceId: string, data: { name: string; description?: string }) {
  const user = await requireUser();
  idSchema.parse(workspaceId);
  const parsed = workspaceUpdateSchema.parse(data);
  await requireWorkspaceAccess(workspaceId, user.id);
  await db.update(workspaces).set({ name: parsed.name, description: parsed.description || null }).where(eq(workspaces.id, workspaceId));
  revalidatePath("/boards");
  revalidatePath(`/w/${workspaceId}`);
}

export async function deleteWorkspace(workspaceId: string) {
  const user = await requireUser();
  idSchema.parse(workspaceId);
  const [ws] = await db.select().from(workspaces).where(eq(workspaces.id, workspaceId)).limit(1);
  if (!ws) throw new Error("Workspace tidak ditemukan");
  if (ws.ownerId !== user.id) throw new Error("Hanya owner yang bisa menghapus workspace");
  await db.delete(workspaces).where(eq(workspaces.id, workspaceId));
  revalidatePath("/boards");
}

export async function removeWorkspaceMember(workspaceId: string, userId: string) {
  const actor = await requireUser();
  idSchema.parse(workspaceId); idSchema.parse(userId);
  await requireWorkspaceAccess(workspaceId, actor.id);
  const [ws] = await db.select().from(workspaces).where(eq(workspaces.id, workspaceId)).limit(1);
  if (ws?.ownerId === userId) throw new Error("Owner tidak bisa dihapus");
  if (actor.id !== userId && ws?.ownerId !== actor.id) throw new Error("Hanya owner atau diri sendiri yang bisa keluar");
  const { sql } = await import("drizzle-orm");
  await db.execute(sql`DELETE FROM "workspace_member" WHERE "workspace_id" = ${workspaceId} AND "user_id" = ${userId}`);
  revalidatePath("/boards");
  revalidatePath(`/w/${workspaceId}`);
}

export async function getWorkspaceMembers(workspaceId: string) {
  const user = await requireUser();
  idSchema.parse(workspaceId);
  await requireWorkspaceAccess(workspaceId, user.id);
  const members = await db.select().from(workspaceMembers).where(eq(workspaceMembers.workspaceId, workspaceId));
  const [ws] = await db.select().from(workspaces).where(eq(workspaces.id, workspaceId)).limit(1);
  const { users } = await import("@/db/schema");
  const allUsers = await db.select().from(users);
  const ids = new Set<string>([ws?.ownerId].filter(Boolean) as string[]);
  for (const m of members) ids.add(m.userId as string);
  return allUsers.filter((u) => ids.has(u.id)).map((u) => ({
    id: u.id, name: u.name, email: u.email, image: u.image,
    role: u.id === ws?.ownerId ? "owner" : (members.find((m) => m.userId === u.id)?.role ?? "member"),
  }));
}
