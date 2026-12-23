"use server";
import { db } from "@/db";
import { cards, activityLogs } from "@/db/schema";
import { requireUser } from "@/lib/auth-helpers";
import { eq, asc } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { cardTitleSchema, cardDescSchema, coverColorSchema, cardPrioritySchema, idSchema } from "@/lib/validators";
import { requireBoardAccess } from "@/lib/access";
import type { CardPriority } from "@/lib/templates";

function nextPos(items: { position: number }[]) {
  if (!items.length) return 1000;
  return Math.max(...items.map((i) => i.position)) + 1000;
}

export async function createCard(listId: string, boardId: string, title: string, priority: CardPriority = "none") {
  const user = await requireUser();
  idSchema.parse(listId);
  idSchema.parse(boardId);
  const clean = cardTitleSchema.parse(title);
  const cleanPriority = cardPrioritySchema.parse(priority);
  await requireBoardAccess(boardId, user.id);
  const existing = await db.select().from(cards).where(eq(cards.listId, listId));
  const pos = nextPos(existing);
  const [row] = await db.insert(cards).values({
    listId,
    title: clean,
    priority: cleanPriority,
    position: pos,
  }).returning();
  await log(boardId, "create_card", `Menambah kartu "${clean}"`);
  revalidatePath(`/b/${boardId}`);
  return row;
}

export async function updateCard(
  cardId: string,
  boardId: string,
  data: Partial<{
    title: string;
    description: string | null;
    dueDate: Date | null;
    isCompleted: boolean;
    priority: CardPriority;
    coverColor: string | null;
  }>
) {
  const user = await requireUser();
  idSchema.parse(cardId);
  idSchema.parse(boardId);
  await requireBoardAccess(boardId, user.id);
  const patch: Record<string, unknown> = {};
  if (data.title !== undefined) patch.title = cardTitleSchema.parse(data.title);
  if (data.description !== undefined) {
    patch.description = data.description === null ? null : cardDescSchema.parse(data.description) ?? data.description;
  }
  if (data.dueDate !== undefined) patch.dueDate = data.dueDate;
  if (data.isCompleted !== undefined) patch.isCompleted = data.isCompleted;
  if (data.priority !== undefined) patch.priority = cardPrioritySchema.parse(data.priority);
  if (data.coverColor !== undefined) {
    patch.coverColor = data.coverColor === null ? null : (coverColorSchema.parse(data.coverColor) as string);
  }
  await db.update(cards).set({ ...patch, updatedAt: new Date() } as any).where(eq(cards.id, cardId));
  await log(boardId, "update_card", "Memperbarui kartu");
  revalidatePath(`/b/${boardId}`);
}

export async function archiveCard(cardId: string, boardId: string, archived: boolean) {
  const user = await requireUser();
  idSchema.parse(cardId);
  idSchema.parse(boardId);
  await requireBoardAccess(boardId, user.id);
  await db.update(cards).set({ isArchived: archived }).where(eq(cards.id, cardId));
  await log(boardId, archived ? "delete_card" : "update_card", archived ? "Mengarsipkan kartu" : "Membuka arsip kartu");
  revalidatePath(`/b/${boardId}`);
}

export async function deleteCard(cardId: string, boardId: string) {
  const user = await requireUser();
  idSchema.parse(cardId);
  idSchema.parse(boardId);
  await requireBoardAccess(boardId, user.id);
  await db.delete(cards).where(eq(cards.id, cardId));
  await log(boardId, "delete_card", "Menghapus kartu");
  revalidatePath(`/b/${boardId}`);
}

export async function toggleCardComplete(cardId: string, boardId: string, isCompleted: boolean) {
  const user = await requireUser();
  idSchema.parse(cardId);
  idSchema.parse(boardId);
  await requireBoardAccess(boardId, user.id);
  await db.update(cards).set({ isCompleted, updatedAt: new Date() }).where(eq(cards.id, cardId));
  await log(boardId, "update_card", isCompleted ? "Menandai selesai" : "Membatalkan status selesai");
  revalidatePath(`/b/${boardId}`);
}

export async function copyCard(cardId: string, boardId: string) {
  const user = await requireUser();
  idSchema.parse(cardId);
  idSchema.parse(boardId);
  await requireBoardAccess(boardId, user.id);
  const [src] = await db.select().from(cards).where(eq(cards.id, cardId)).limit(1);
  if (!src) throw new Error("Kartu tidak ditemukan");
  const existing = await db.select().from(cards).where(eq(cards.listId, src.listId));
  const pos = nextPos(existing);
  const [copy] = await db.insert(cards).values({
    listId: src.listId,
    title: `${src.title} (salinan)`,
    description: src.description,
    position: pos,
    dueDate: src.dueDate,
    isCompleted: false,
    priority: src.priority,
    coverColor: src.coverColor,
    isArchived: false,
  }).returning();
  await log(boardId, "create_card", `Menyalin kartu "${src.title}"`);
  revalidatePath(`/b/${boardId}`);
  return copy;
}

export async function moveCardToList(cardId: string, sourceListId: string, destListId: string, boardId: string) {
  const user = await requireUser();
  idSchema.parse(cardId);
  idSchema.parse(sourceListId);
  idSchema.parse(destListId);
  idSchema.parse(boardId);
  await requireBoardAccess(boardId, user.id);
  if (sourceListId === destListId) return;
  const destCards = await db.select().from(cards).where(eq(cards.listId, destListId));
  const pos = nextPos(destCards);
  await db.update(cards).set({ listId: destListId, position: pos, updatedAt: new Date() }).where(eq(cards.id, cardId));
  await log(boardId, "move_card", "Memindahkan kartu ke daftar lain");
  revalidatePath(`/b/${boardId}`);
}

export async function moveCard(data: {
  cardId: string;
  sourceListId: string;
  destListId: string;
  sourceIndex: number;
  destIndex: number;
  boardId: string;
}) {
  const user = await requireUser();
  idSchema.parse(data.cardId);
  idSchema.parse(data.sourceListId);
  idSchema.parse(data.destListId);
  idSchema.parse(data.boardId);
  await requireBoardAccess(data.boardId, user.id);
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
  await log(boardId, "move_card", "Memindahkan kartu");
  revalidatePath(`/b/${boardId}`);
}

async function log(boardId: string, actionType: any, details: string) {
  try {
    const user = await requireUser();
    await db.insert(activityLogs).values({ boardId, userId: user.id, actionType, details });
  } catch {}
}
