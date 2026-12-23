"use server";
import { db } from "@/db";
import { lists, cards, activityLogs } from "@/db/schema";
import { requireUser } from "@/lib/auth-helpers";
import { eq, asc } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { listTitleSchema, wipLimitSchema, idSchema } from "@/lib/validators";
import { requireBoardAccess } from "@/lib/access";

function nextPosition(items: { position: number }[]) {
  if (items.length === 0) return 1000;
  return Math.max(...items.map((i) => i.position)) + 1000;
}

export async function createList(boardId: string, title: string, wipLimit: number | null = null) {
  const user = await requireUser();
  idSchema.parse(boardId);
  const clean = listTitleSchema.parse(title);
  const cleanWip = wipLimitSchema.parse(wipLimit);
  await requireBoardAccess(boardId, user.id);
  const existing = await db.select().from(lists).where(eq(lists.boardId, boardId));
  const pos = nextPosition(existing);
  const [row] = await db.insert(lists).values({ boardId, title: clean, position: pos, wipLimit: cleanWip }).returning();
  await log(boardId, "create_list", `Membuat daftar "${clean}"`);
  revalidatePath(`/b/${boardId}`);
  return row;
}

export async function updateListTitle(listId: string, boardId: string, title: string) {
  const user = await requireUser();
  idSchema.parse(listId);
  idSchema.parse(boardId);
  const clean = listTitleSchema.parse(title);
  await requireBoardAccess(boardId, user.id);
  await db.update(lists).set({ title: clean }).where(eq(lists.id, listId));
  await log(boardId, "update_list", `Mengganti judul daftar menjadi "${clean}"`);
  revalidatePath(`/b/${boardId}`);
}

export async function updateListWipLimit(listId: string, boardId: string, wipLimit: number | null) {
  const user = await requireUser();
  idSchema.parse(listId);
  idSchema.parse(boardId);
  const cleanWip = wipLimitSchema.parse(wipLimit);
  await requireBoardAccess(boardId, user.id);
  await db.update(lists).set({ wipLimit: cleanWip }).where(eq(lists.id, listId));
  await log(
    boardId,
    "update_list",
    cleanWip ? `Mengatur batas WIP daftar menjadi ${cleanWip}` : "Menghapus batas WIP daftar"
  );
  revalidatePath(`/b/${boardId}`);
}

export async function deleteList(listId: string, boardId: string) {
  const user = await requireUser();
  idSchema.parse(listId);
  idSchema.parse(boardId);
  await requireBoardAccess(boardId, user.id);
  await db.delete(lists).where(eq(lists.id, listId));
  await log(boardId, "delete_list", "Menghapus daftar");
  revalidatePath(`/b/${boardId}`);
}

export async function archiveList(listId: string, boardId: string, archived: boolean) {
  const user = await requireUser();
  idSchema.parse(listId);
  idSchema.parse(boardId);
  await requireBoardAccess(boardId, user.id);
  await db.update(lists).set({ isArchived: archived }).where(eq(lists.id, listId));
  await log(boardId, archived ? "delete_list" : "update_list", archived ? "Mengarsipkan daftar" : "Membuka arsip daftar");
  revalidatePath(`/b/${boardId}`);
}

export async function reorderLists(boardId: string, orderedIds: string[]) {
  const user = await requireUser();
  idSchema.parse(boardId);
  orderedIds.forEach((id) => idSchema.parse(id));
  await requireBoardAccess(boardId, user.id);
  for (let i = 0; i < orderedIds.length; i++) {
    await db.update(lists).set({ position: (i + 1) * 1000 }).where(eq(lists.id, orderedIds[i]));
  }
  await log(boardId, "reorder_list", "Mengurutkan daftar");
  revalidatePath(`/b/${boardId}`);
}

export async function copyList(listId: string, boardId: string) {
  const user = await requireUser();
  idSchema.parse(listId);
  idSchema.parse(boardId);
  await requireBoardAccess(boardId, user.id);
  const [src] = await db.select().from(lists).where(eq(lists.id, listId)).limit(1);
  if (!src) throw new Error("Daftar tidak ditemukan");
  const existing = await db.select().from(lists).where(eq(lists.boardId, boardId));
  const pos = nextPosition(existing);
  const [newList] = await db.insert(lists).values({
    boardId,
    title: `${src.title} (salinan)`,
    position: pos,
    wipLimit: src.wipLimit,
  }).returning();
  const srcCards = await db.select().from(cards).where(eq(cards.listId, listId)).orderBy(asc(cards.position));
  for (const c of srcCards) {
    await db.insert(cards).values({
      listId: newList.id,
      title: c.title,
      description: c.description,
      position: c.position,
      dueDate: c.dueDate,
      isCompleted: c.isCompleted,
      priority: c.priority,
      coverColor: c.coverColor,
    });
  }
  await log(boardId, "create_list", `Menyalin daftar "${src.title}"`);
  revalidatePath(`/b/${boardId}`);
  return newList;
}

async function log(boardId: string, actionType: any, details: string) {
  try {
    const user = await requireUser();
    await db.insert(activityLogs).values({ boardId, userId: user.id, actionType, details });
  } catch {}
}
