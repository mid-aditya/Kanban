"use server";
import { db } from "@/db";
import { boards, workspaces, activityLogs } from "@/db/schema";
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
  await db.insert(activityLogs).values({
    boardId: board.id,
    userId: user.id,
    actionType: "create_board",
    details: `Created board "${board.title}"`,
  });
  revalidatePath("/boards");
  return board;
}

export async function getBoards() {
  await requireUser();
  const all = await db.select().from(boards).orderBy(asc(boards.createdAt));
  return all;
}

export async function getBoardWithLists(boardId: string) {
  await requireUser();
  const [board] = await db.select().from(boards).where(eq(boards.id, boardId)).limit(1);
  if (!board) return null;
  // we will fetch lists/cards in page query (joins)
  return board;
}

export async function deleteBoard(boardId: string) {
  const user = await requireUser();
  await db.delete(boards).where(eq(boards.id, boardId));
  revalidatePath("/boards");
}

export async function updateBoardTitle(boardId: string, title: string) {
  await requireUser();
  await db.update(boards).set({ title }).where(eq(boards.id, boardId));
  revalidatePath(`/b/${boardId}`);
}
