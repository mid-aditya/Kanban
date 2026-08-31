import { db } from "@/db";
import { boards, workspaces, workspaceMembers, boardMembers } from "@/db/schema";
import { eq, and } from "drizzle-orm";

export async function hasWorkspaceAccess(userId: string, workspaceId: string): Promise<boolean> {
  const [ws] = await db.select().from(workspaces).where(eq(workspaces.id, workspaceId)).limit(1);
  if (!ws) return false;
  if (ws.ownerId === userId) return true;
  const [member] = await db.select().from(workspaceMembers).where(and(eq(workspaceMembers.workspaceId, workspaceId), eq(workspaceMembers.userId, userId))).limit(1);
  return !!member;
}

export async function hasBoardAccess(userId: string, boardId: string): Promise<boolean> {
  const [board] = await db.select().from(boards).where(eq(boards.id, boardId)).limit(1);
  if (!board) return false;
  if (board.visibility === "public") return true;
  // check workspace membership / owner
  if (await hasWorkspaceAccess(userId, board.workspaceId)) return true;
  const [bm] = await db.select().from(boardMembers).where(and(eq(boardMembers.boardId, boardId), eq(boardMembers.userId, userId))).limit(1);
  return !!bm;
}

export async function requireWorkspaceAccess(workspaceId: string, userId: string) {
  const ok = await hasWorkspaceAccess(userId, workspaceId);
  if (!ok) throw new Error("Forbidden: kamu bukan anggota workspace ini");
}

export async function requireBoardAccess(boardId: string, userId: string) {
  const ok = await hasBoardAccess(userId, boardId);
  if (!ok) throw new Error("Forbidden: kamu bukan anggota papan ini");
}

/** Untuk aksi list/card yang butuh boardId, cukup guard board */
export async function assertBoardAccess(boardId: string, userId: string) {
  await requireBoardAccess(boardId, userId);
}
