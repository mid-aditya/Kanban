"use server";
import { db } from "@/db";
import { labels, cardLabels, checklists, checklistItems, comments, activityLogs } from "@/db/schema";
import { requireUser } from "@/lib/auth-helpers";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { sql } from "drizzle-orm";

export async function createLabel(boardId: string, name: string, color: string) {
  await requireUser();
  const [row] = await db.insert(labels).values({ boardId, name: name || null, color }).returning();
  revalidatePath(`/b/${boardId}`);
  return row;
}

export async function toggleCardLabel(cardId: string, labelId: string, boardId: string) {
  await requireUser();
  const all = await db.select().from(cardLabels);
  const has = all.some((r) => r.cardId === cardId && r.labelId === labelId);
  if (has) {
    await db.execute(sql`DELETE FROM "card_label" WHERE "card_id" = ${cardId} AND "label_id" = ${labelId}`);
  } else {
    await db.insert(cardLabels).values({ cardId, labelId });
  }
  revalidatePath(`/b/${boardId}`);
}

export async function createChecklist(cardId: string, boardId: string, title: string) {
  await requireUser();
  const existing = await db.select().from(checklists).where(eq(checklists.cardId, cardId));
  const pos = existing.length ? Math.max(...existing.map((c) => c.position)) + 1000 : 1000;
  const [row] = await db.insert(checklists).values({ cardId, title, position: pos }).returning();
  revalidatePath(`/b/${boardId}`);
  return row;
}

export async function addChecklistItem(checklistId: string, boardId: string, title: string) {
  await requireUser();
  const existing = await db.select().from(checklistItems).where(eq(checklistItems.checklistId, checklistId));
  const pos = existing.length ? Math.max(...existing.map((c) => c.position)) + 1000 : 1000;
  const [row] = await db.insert(checklistItems).values({ checklistId, title, position: pos }).returning();
  revalidatePath(`/b/${boardId}`);
  return row;
}

export async function toggleChecklistItem(itemId: string, boardId: string, isCompleted: boolean) {
  await requireUser();
  await db.update(checklistItems).set({ isCompleted }).where(eq(checklistItems.id, itemId));
  revalidatePath(`/b/${boardId}`);
}

export async function deleteChecklistItem(itemId: string, boardId: string) {
  await requireUser();
  await db.delete(checklistItems).where(eq(checklistItems.id, itemId));
  revalidatePath(`/b/${boardId}`);
}

export async function deleteChecklist(checklistId: string, boardId: string) {
  await requireUser();
  await db.delete(checklists).where(eq(checklists.id, checklistId));
  revalidatePath(`/b/${boardId}`);
}

export async function addComment(cardId: string, boardId: string, text: string) {
  const user = await requireUser();
  if (!text.trim()) throw new Error("Empty");
  const [row] = await db.insert(comments).values({ cardId, userId: user.id, text: text.trim() }).returning();
  await db.insert(activityLogs).values({ boardId, userId: user.id, actionType: "add_comment", details: text.slice(0, 120) });
  revalidatePath(`/b/${boardId}`);
  return row;
}
