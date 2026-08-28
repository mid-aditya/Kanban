"use server";
import { db } from "@/db";
import { cards, activityLogs } from "@/db/schema";
import { requireUser } from "@/lib/auth-helpers";
import { eq, asc } from "drizzle-orm";
import { revalidatePath } from "next/cache";

function nextPos(items: { position: number }[]) {
  if (!items.length) return 1000;
  return Math.max(...items.map((i) => i.position)) + 1000;
}

export async function createCard(listId: string, boardId: string, title: string) {
  await requireUser();
  if (!title.trim()) throw new Error("Title required");
  const existing = await db.select().from(cards).where(eq(cards.listId, listId));
  const pos = nextPos(existing);
  const [row] = await db.insert(cards).values({ listId, title: title.trim(), position: pos }).returning();
  await log(boardId, "create_card", `Menambah kartu "${title.trim()}"`);
  revalidatePath(`/b/${boardId}`);
  return row;
}

export async function updateCard(cardId: string, boardId: string, data: Partial<{ title: string; description: string | null; dueDate: Date | null; isCompleted: boolean; coverColor: string | null }>) {
  await requireUser();
  await db.update(cards).set({ ...data, updatedAt: new Date() }).where(eq(cards.id, cardId));
  await log(boardId, "update_card", `Memperbarui kartu`);
  revalidatePath(`/b/${boardId}`);
}

export async function archiveCard(cardId: string, boardId: string, archived: boolean) {
  await requireUser();
  await db.update(cards).set({ isArchived: archived }).where(eq(cards.id, cardId));
  await log(boardId, archived ? "delete_card" : "update_card", archived ? "Mengarsipkan kartu" : "Membuka arsip kartu");
  revalidatePath(`/b/${boardId}`);
}

export async function deleteCard(cardId: string, boardId: string) {
  await requireUser();
  await db.delete(cards).where(eq(cards.id, cardId));
  await log(boardId, "delete_card", "Menghapus kartu");
  revalidatePath(`/b/${boardId}`);
}

export async function toggleCardComplete(cardId: string, boardId: string, isCompleted: boolean) {
  await requireUser();
  await db.update(cards).set({ isCompleted, updatedAt: new Date() }).where(eq(cards.id, cardId));
  await log(boardId, "update_card", isCompleted ? "Menandai selesai" : "Batal selesai");
  revalidatePath(`/b/${boardId}`);
}

export async function copyCard(cardId: string, boardId: string) {
  await requireUser();
  const [src] = await db.select().from(cards).where(eq(cards.id, cardId)).limit(1);
  if (!src) throw new Error("Not found");
  const existing = await db.select().from(cards).where(eq(cards.listId, src.listId));
  const pos = nextPos(existing);
  const [copy] = await db.insert(cards).values({ ...src, id: undefined as any, title: `${src.title} (salinan)`, position: pos, isArchived: false, createdAt: new Date(), updatedAt: new Date() } as any).returning();
  await log(boardId, "create_card", `Menyalin kartu "${src.title}"`);
  revalidatePath(`/b/${boardId}`);
  return copy;
}

export async function moveCard(data: {
  cardId: string;
  sourceListId: string;
  destListId: string;
  sourceIndex: number;
  destIndex: number;
  boardId: string;
}) {
  await requireUser();
  const { cardId, destListId, destIndex, boardId } = data;
  const destCards = await db.select().from(cards).where(eq(cards.listId, destListId)).orderBy(asc(cards.position));
  const filtered = destCards.filter((c) => c.id !== cardId);
  filtered.splice(destIndex, 0, { id: cardId, position: 0 } as any);
  for (let i = 0; i < filtered.length; i++) {
    await db.update(cards).set({ position: (i + 1) * 1000, listId: destListId }).where(eq(cards.id, filtered[i].id));
  }
  if (data.sourceListId !== destListId) {
    const sourceCards = await db.select().from(cards).where(eq(cards.listId, data.sourceListId)).orderBy(asc(cards.position));
    const remaining = sourceCards.filter((c) => c.id !== cardId);
    for (let i = 0; i < remaining.length; i++) {
      await db.update(cards).set({ position: (i + 1) * 1000 }).where(eq(cards.id, remaining[i].id));
    }
  }
  await log(boardId, "move_card", `Memindahkan kartu`);
  revalidatePath(`/b/${boardId}`);
}

async function log(boardId: string, actionType: any, details: string) {
  try {
    const user = await requireUser();
    await db.insert(activityLogs).values({ boardId, userId: user.id, actionType, details });
  } catch {}
}
