"use server";
import { db } from "@/db";
import { boards, activityLogs, lists, cards, labels } from "@/db/schema";
import { requireUser } from "@/lib/auth-helpers";
import { eq, asc } from "drizzle-orm";
import { revalidatePath } from "next/cache";

export async function createBoard(data: {
  workspaceId: string;
  title: string;
  imageId?: string;
  imageThumbUrl?: string;
  imageFullUrl?: string;
  imageLinkHTML?: string;
  imageUserName?: string;
}) {
  const user = await requireUser();
  if (!data.title.trim()) throw new Error("Title required");
  const [board] = await db.insert(boards).values({
    workspaceId: data.workspaceId,
    title: data.title.trim(),
    imageId: data.imageId ?? null,
    imageThumbUrl: data.imageThumbUrl ?? null,
    imageFullUrl: data.imageFullUrl ?? null,
    imageLinkHTML: data.imageLinkHTML ?? null,
    imageUserName: data.imageUserName ?? null,
  }).returning();
  await db.insert(activityLogs).values({ boardId: board.id, userId: user.id, actionType: "create_board", details: `Membuat papan "${board.title}"` });
  revalidatePath("/boards");
  return board;
}

export async function getBoards() {
  await requireUser();
  return db.select().from(boards).orderBy(asc(boards.createdAt));
}

export async function getBoardWithLists(boardId: string) {
  await requireUser();
  const [board] = await db.select().from(boards).where(eq(boards.id, boardId)).limit(1);
  return board ?? null;
}

export async function deleteBoard(boardId: string) {
  await requireUser();
  await db.delete(boards).where(eq(boards.id, boardId));
  revalidatePath("/boards");
}

export async function archiveBoard(boardId: string, archived: boolean) {
  const user = await requireUser();
  await db.update(boards).set({ isArchived: archived }).where(eq(boards.id, boardId));
  await db.insert(activityLogs).values({ boardId, userId: user.id, actionType: archived ? "delete_board" : "update_board", details: archived ? "Mengarsipkan papan" : "Membuka arsip papan" });
  revalidatePath("/boards");
}

export async function toggleStarBoard(boardId: string) {
  const user = await requireUser();
  const [b] = await db.select().from(boards).where(eq(boards.id, boardId)).limit(1);
  if (!b) throw new Error("Not found");
  await db.update(boards).set({ isStarred: !b.isStarred }).where(eq(boards.id, boardId));
  await db.insert(activityLogs).values({ boardId, userId: user.id, actionType: "update_board", details: !b.isStarred ? "Menandai bintang" : "Hapus bintang" });
  revalidatePath("/boards");
}

export async function updateBoardTitle(boardId: string, title: string) {
  const user = await requireUser();
  await db.update(boards).set({ title }).where(eq(boards.id, boardId));
  await db.insert(activityLogs).values({ boardId, userId: user.id, actionType: "update_board", details: `Mengganti judul menjadi "${title}"` });
  revalidatePath(`/b/${boardId}`);
}

export async function copyBoard(boardId: string) {
  const user = await requireUser();
  const [src] = await db.select().from(boards).where(eq(boards.id, boardId)).limit(1);
  if (!src) throw new Error("Board not found");
  const [copy] = await db.insert(boards).values({ workspaceId: src.workspaceId, title: `${src.title} (salinan)`, imageThumbUrl: src.imageThumbUrl, imageFullUrl: src.imageFullUrl, imageLinkHTML: src.imageLinkHTML, imageUserName: src.imageUserName, visibility: src.visibility }).returning();
  // copy labels
  const srcLabels = await db.select().from(labels).where(eq(labels.boardId, boardId));
  const labelMap = new Map<string, string>();
  for (const lb of srcLabels) {
    const [nl] = await db.insert(labels).values({ boardId: copy.id, name: lb.name, color: lb.color }).returning();
    labelMap.set(lb.id, nl.id);
  }
  const srcLists = await db.select().from(lists).where(eq(lists.boardId, boardId));
  for (const l of srcLists) {
    const [nl] = await db.insert(lists).values({ boardId: copy.id, title: l.title, position: l.position }).returning();
    const srcCards = await db.select().from(cards).where(eq(cards.listId, l.id));
    for (const c of srcCards) {
      await db.insert(cards).values({ listId: nl.id, title: c.title, description: c.description, position: c.position, dueDate: c.dueDate, isCompleted: c.isCompleted, coverColor: c.coverColor } as any);
    }
  }
  await db.insert(activityLogs).values({ boardId: copy.id, userId: user.id, actionType: "create_board", details: `Menyalin dari "${src.title}"` });
  revalidatePath("/boards");
  return copy;
}
