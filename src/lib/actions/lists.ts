"use server";
import { db } from "@/db";
import { lists, cards } from "@/db/schema";
import { requireUser } from "@/lib/auth-helpers";
import { eq, asc } from "drizzle-orm";
import { revalidatePath } from "next/cache";

function nextPosition(items: { position: number }[]) {
  if (items.length === 0) return 1000;
  return Math.max(...items.map((i) => i.position)) + 1000;
}

export async function createList(boardId: string, title: string) {
  await requireUser();
  if (!title.trim()) throw new Error("Title required");
  const existing = await db.select().from(lists).where(eq(lists.boardId, boardId));
  const pos = nextPosition(existing);
  const [row] = await db.insert(lists).values({ boardId, title: title.trim(), position: pos }).returning();
  revalidatePath(`/b/${boardId}`);
  return row;
}

export async function updateListTitle(listId: string, boardId: string, title: string) {
  await requireUser();
  await db.update(lists).set({ title }).where(eq(lists.id, listId));
  revalidatePath(`/b/${boardId}`);
}

export async function deleteList(listId: string, boardId: string) {
  await requireUser();
  await db.delete(lists).where(eq(lists.id, listId));
  revalidatePath(`/b/${boardId}`);
}

export async function reorderLists(boardId: string, orderedIds: string[]) {
  await requireUser();
  // assign new positions spaced 1000 apart
  for (let i = 0; i < orderedIds.length; i++) {
    await db.update(lists).set({ position: (i + 1) * 1000 }).where(eq(lists.id, orderedIds[i]));
  }
  revalidatePath(`/b/${boardId}`);
}

export async function copyList(listId: string, boardId: string) {
  await requireUser();
  const [src] = await db.select().from(lists).where(eq(lists.id, listId)).limit(1);
  if (!src) throw new Error("List not found");
  const existing = await db.select().from(lists).where(eq(lists.boardId, boardId));
  const pos = nextPosition(existing);
  const [newList] = await db.insert(lists).values({ boardId, title: `${src.title} (copy)`, position: pos }).returning();
  const srcCards = await db.select().from(cards).where(eq(cards.listId, listId)).orderBy(asc(cards.position));
  for (const c of srcCards) {
    await db.insert(cards).values({
      listId: newList.id, title: c.title, description: c.description,
      position: c.position, dueDate: c.dueDate, isCompleted: c.isCompleted, coverColor: c.coverColor
    });
  }
  revalidatePath(`/b/${boardId}`);
  return newList;
}
