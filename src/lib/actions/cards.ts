"use server";
import { db } from "@/db";
import { cards, lists } from "@/db/schema";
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
  revalidatePath(`/b/${boardId}`);
  return row;
}

export async function updateCard(cardId: string, boardId: string, data: Partial<{ title: string; description: string | null; dueDate: Date | null; isCompleted: boolean; coverColor: string | null }>) {
  await requireUser();
  await db.update(cards).set({ ...data, updatedAt: new Date() }).where(eq(cards.id, cardId));
  revalidatePath(`/b/${boardId}`);
}

export async function deleteCard(cardId: string, boardId: string) {
  await requireUser();
  await db.delete(cards).where(eq(cards.id, cardId));
  revalidatePath(`/b/${boardId}`);
}

export async function copyCard(cardId: string, boardId: string) {
  await requireUser();
  const [src] = await db.select().from(cards).where(eq(cards.id, cardId)).limit(1);
  if (!src) throw new Error("Not found");
  const existing = await db.select().from(cards).where(eq(cards.listId, src.listId));
  const pos = nextPos(existing);
  const [copy] = await db.insert(cards).values({ ...src, id: undefined as any, title: `${src.title} (copy)`, position: pos, createdAt: new Date(), updatedAt: new Date() } as any).returning();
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
  // Fetch cards in destination list ordered
  const destCards = await db.select().from(cards).where(eq(cards.listId, destListId)).orderBy(asc(cards.position));
  // Filter out moving card if same list
  const filtered = destCards.filter((c) => c.id !== cardId);
  filtered.splice(destIndex, 0, { id: cardId, position: 0 } as any);
  // Assign new positions spaced 1000
  for (let i = 0; i < filtered.length; i++) {
    await db.update(cards).set({ position: (i + 1) * 1000, listId: destListId }).where(eq(cards.id, filtered[i].id));
  }
  // If moving within same list, above covers it. If across lists, also need to reorder source list implicitly — but our loop for dest handles moved card; source list gap will be compacted on next fetch (positions remain but ordering via position still works). To keep tidy, reorder source list too:
  if (data.sourceListId !== destListId) {
    const sourceCards = await db.select().from(cards).where(eq(cards.listId, data.sourceListId)).orderBy(asc(cards.position));
    const remaining = sourceCards.filter((c) => c.id !== cardId);
    for (let i = 0; i < remaining.length; i++) {
      await db.update(cards).set({ position: (i + 1) * 1000 }).where(eq(cards.id, remaining[i].id));
    }
  }
  revalidatePath(`/b/${boardId}`);
}
