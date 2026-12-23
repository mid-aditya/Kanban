"use server";
import { db } from "@/db";
import { labels, cardLabels, checklists, checklistItems, comments, activityLogs, cardMembers, boardMembers, attachments, users, workspaces, workspaceMembers, boards, cards, lists } from "@/db/schema";
import fs from "fs/promises";
import path from "path";
import { requireUser } from "@/lib/auth-helpers";
import { eq, ilike } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { sql } from "drizzle-orm";
import { labelNameSchema, labelColorSchema, checklistTitleSchema, checklistItemTitleSchema, commentTextSchema, attachmentUrlSchema, attachmentNameSchema, emailSchema, idSchema } from "@/lib/validators";
import { requireBoardAccess, requireWorkspaceAccess } from "@/lib/access";

async function log(boardId: string, actionType: any, details: string) {
  try {
    const user = await requireUser();
    await db.insert(activityLogs).values({ boardId, userId: user.id, actionType, details });
  } catch {}
}

// ── LABELS ──
export async function createLabel(boardId: string, name: string, color: string) {
  const user = await requireUser();
  idSchema.parse(boardId);
  labelColorSchema.parse(color);
  const cleanName = labelNameSchema.parse(name) || null;
  await requireBoardAccess(boardId, user.id);
  const [row] = await db.insert(labels).values({ boardId, name: cleanName, color }).returning();
  await log(boardId, "add_label", `Membuat label "${name || color}"`);
  revalidatePath(`/b/${boardId}`);
  return row;
}

export async function toggleCardLabel(cardId: string, labelId: string, boardId: string) {
  const user = await requireUser();
  idSchema.parse(cardId); idSchema.parse(labelId); idSchema.parse(boardId);
  await requireBoardAccess(boardId, user.id);
  const all = await db.select().from(cardLabels);
  const has = all.some((r) => r.cardId === cardId && r.labelId === labelId);
  if (has) {
    await db.execute(sql`DELETE FROM "card_label" WHERE "card_id" = ${cardId} AND "label_id" = ${labelId}`);
    await log(boardId, "add_label", "Melepas label");
  } else {
    await db.insert(cardLabels).values({ cardId, labelId });
    await log(boardId, "add_label", "Menambah label");
  }
  revalidatePath(`/b/${boardId}`);
}

// ── CHECKLIST ──
export async function createChecklist(cardId: string, boardId: string, title: string) {
  const user = await requireUser();
  idSchema.parse(cardId); idSchema.parse(boardId);
  const clean = checklistTitleSchema.parse(title);
  await requireBoardAccess(boardId, user.id);
  const existing = await db.select().from(checklists).where(eq(checklists.cardId, cardId));
  const pos = existing.length ? Math.max(...existing.map((c) => c.position)) + 1000 : 1000;
  const [row] = await db.insert(checklists).values({ cardId, title: clean, position: pos }).returning();
  await log(boardId, "add_checklist", `Menambah checklist "${clean}"`);
  revalidatePath(`/b/${boardId}`);
  return row;
}

export async function addChecklistItem(checklistId: string, boardId: string, title: string) {
  const user = await requireUser();
  idSchema.parse(checklistId); idSchema.parse(boardId);
  const clean = checklistItemTitleSchema.parse(title);
  await requireBoardAccess(boardId, user.id);
  const existing = await db.select().from(checklistItems).where(eq(checklistItems.checklistId, checklistId));
  const pos = existing.length ? Math.max(...existing.map((c) => c.position)) + 1000 : 1000;
  const [row] = await db.insert(checklistItems).values({ checklistId, title: clean, position: pos }).returning();
  await log(boardId, "update_checklist", `Menambah item "${clean}"`);
  revalidatePath(`/b/${boardId}`);
  return row;
}

export async function toggleChecklistItem(itemId: string, boardId: string, isCompleted: boolean) {
  const user = await requireUser();
  idSchema.parse(itemId); idSchema.parse(boardId);
  await requireBoardAccess(boardId, user.id);
  await db.update(checklistItems).set({ isCompleted }).where(eq(checklistItems.id, itemId));
  await log(boardId, "update_checklist", isCompleted ? "Mencentang item" : "Membuka item");
  revalidatePath(`/b/${boardId}`);
}

export async function deleteChecklistItem(itemId: string, boardId: string) {
  const user = await requireUser();
  idSchema.parse(itemId); idSchema.parse(boardId);
  await requireBoardAccess(boardId, user.id);
  await db.delete(checklistItems).where(eq(checklistItems.id, itemId));
  revalidatePath(`/b/${boardId}`);
}

export async function deleteChecklist(checklistId: string, boardId: string) {
  const user = await requireUser();
  idSchema.parse(checklistId); idSchema.parse(boardId);
  await requireBoardAccess(boardId, user.id);
  await db.delete(checklists).where(eq(checklists.id, checklistId));
  await log(boardId, "update_checklist", "Menghapus checklist");
  revalidatePath(`/b/${boardId}`);
}

// ── COMMENTS ──
export async function addComment(cardId: string, boardId: string, text: string) {
  const user = await requireUser();
  idSchema.parse(cardId); idSchema.parse(boardId);
  const clean = commentTextSchema.parse(text);
  await requireBoardAccess(boardId, user.id);
  const [row] = await db.insert(comments).values({ cardId, userId: user.id, text: clean }).returning();
  await db.insert(activityLogs).values({ boardId, userId: user.id, actionType: "add_comment", details: clean.slice(0, 120) });
  revalidatePath(`/b/${boardId}`);
  return row;
}

export async function updateComment(commentId: string, boardId: string, text: string) {
  const user = await requireUser();
  idSchema.parse(commentId); idSchema.parse(boardId);
  const clean = commentTextSchema.parse(text);
  await requireBoardAccess(boardId, user.id);
  const [existing] = await db.select().from(comments).where(eq(comments.id, commentId)).limit(1);
  if (!existing) throw new Error("Komentar tidak ditemukan");
  if (existing.userId !== user.id) throw new Error("Hanya penulis yang dapat mengedit komentar ini");
  await db.update(comments).set({ text: clean }).where(eq(comments.id, commentId));
  revalidatePath(`/b/${boardId}`);
}

export async function deleteComment(commentId: string, boardId: string) {
  const user = await requireUser();
  idSchema.parse(commentId); idSchema.parse(boardId);
  await requireBoardAccess(boardId, user.id);
  const [existing] = await db.select().from(comments).where(eq(comments.id, commentId)).limit(1);
  if (!existing) throw new Error("Komentar tidak ditemukan");
  if (existing.userId !== user.id) throw new Error("Hanya penulis yang dapat menghapus komentar ini");
  await db.delete(comments).where(eq(comments.id, commentId));
  revalidatePath(`/b/${boardId}`);
}

// ── CARD MEMBERS ──
export async function toggleCardMember(cardId: string, memberUserId: string, boardId: string) {
  const user = await requireUser();
  idSchema.parse(cardId); idSchema.parse(memberUserId); idSchema.parse(boardId);
  await requireBoardAccess(boardId, user.id);
  const all = await db.select().from(cardMembers);
  const has = all.some((r) => r.cardId === cardId && r.userId === memberUserId);
  if (has) {
    await db.execute(sql`DELETE FROM "card_member" WHERE "card_id" = ${cardId} AND "user_id" = ${memberUserId}`);
    await log(boardId, "add_member", "Melepas anggota dari kartu");
  } else {
    await db.insert(cardMembers).values({ cardId, userId: memberUserId });
    await log(boardId, "add_member", "Menambah anggota ke kartu");
  }
  revalidatePath(`/b/${boardId}`);
}

export async function getBoardMembers(boardId: string) {
  const user = await requireUser();
  idSchema.parse(boardId);
  await requireBoardAccess(boardId, user.id);
  const [board] = await db.select().from(boards).where(eq(boards.id, boardId)).limit(1);
  if (!board) return [];
  // members = boardMembers + workspaceMembers + owner
  const bm = await db.select().from(boardMembers).where(eq(boardMembers.boardId, boardId));
  const wsMembers = await db.select().from(workspaceMembers).where(eq(workspaceMembers.workspaceId, board.workspaceId));
  const [ws] = await db.select().from(workspaces).where(eq(workspaces.id, board.workspaceId)).limit(1);
  const userIds = new Set<string>([ws?.ownerId].filter(Boolean) as string[]);
  for (const m of bm) userIds.add(m.userId as string);
  for (const m of wsMembers) userIds.add(m.userId as string);
  if (userIds.size === 0) return [];
  const allUsers = await db.select().from(users);
  return allUsers.filter((u) => userIds.has(u.id));
}

// ── BOARD MEMBERS ──
export async function inviteBoardMember(boardId: string, email: string) {
  const actor = await requireUser();
  idSchema.parse(boardId);
  const cleanEmail = emailSchema.parse(email);
  await requireBoardAccess(boardId, actor.id);
  const [user] = await db.select().from(users).where(eq(users.email, email.trim().toLowerCase())).limit(1);
  if (!user) throw new Error("User dengan email tersebut tidak ditemukan. Minta mereka daftar dulu.");
  const existing = await db.select().from(boardMembers).where(eq(boardMembers.boardId, boardId));
  if (existing.some((m) => m.userId === user.id)) throw new Error("Sudah menjadi anggota papan");
  await db.insert(boardMembers).values({ boardId, userId: user.id, role: "member" });
  await log(boardId, "add_member", `Mengundang ${email} ke papan`);
  revalidatePath(`/b/${boardId}`);
  return user;
}

// ── WORKSPACE INVITE ──
export async function inviteWorkspaceMember(workspaceId: string, email: string) {
  const actor = await requireUser();
  idSchema.parse(workspaceId);
  const cleanEmail = emailSchema.parse(email);
  await requireWorkspaceAccess(workspaceId, actor.id);
  const [user] = await db.select().from(users).where(eq(users.email, cleanEmail)).limit(1);
  if (!user) throw new Error("User tidak ditemukan. Minta mereka daftar dulu.");
  const existing = await db.select().from(workspaceMembers).where(eq(workspaceMembers.workspaceId, workspaceId));
  if (existing.some((m) => m.userId === user.id)) throw new Error("Sudah menjadi anggota workspace");
  await db.insert(workspaceMembers).values({ workspaceId, userId: user.id, role: "member" });
  revalidatePath("/boards");
  return user;
}

// ── ATTACHMENTS (link) ──
export async function addAttachment(cardId: string, boardId: string, url: string, name: string) {
  const user = await requireUser();
  idSchema.parse(cardId); idSchema.parse(boardId);
  const cleanUrl = attachmentUrlSchema.parse(url);
  const cleanName = attachmentNameSchema.parse(name);
  await requireBoardAccess(boardId, user.id);
  const [row] = await db.insert(attachments).values({ cardId, userId: user.id, url: cleanUrl, name: cleanName }).returning();
  await log(boardId, "update_card", `Menambah lampiran "${cleanName}"`);
  revalidatePath(`/b/${boardId}`);
  return row;
}

export async function uploadAttachmentFile(cardId: string, boardId: string, formData: FormData) {
  const user = await requireUser();
  idSchema.parse(cardId);
  idSchema.parse(boardId);
  await requireBoardAccess(boardId, user.id);
  const file = formData.get("file") as File | null;
  if (!file || !file.name) throw new Error("File wajib");
  if (!file.name.trim()) throw new Error("File wajib");
  if (file.size > 10 * 1024 * 1024) throw new Error("File maksimal 10MB");
  let name = file.name.trim();
  if (name.length > 255) name = name.slice(0, 255);
  if (!name) throw new Error("File wajib");
  const bytes = await file.arrayBuffer();
  const buffer = Buffer.from(bytes);
  const sanitized = name.replace(/[^a-zA-Z0-9._-]/g, "_");
  const fileName = `${Date.now()}-${sanitized}`;
  const dir = path.join(process.cwd(), "public", "uploads");
  await fs.mkdir(dir, { recursive: true });
  await fs.writeFile(path.join(dir, fileName), buffer);
  const url = `/uploads/${fileName}`;
  const [row] = await db.insert(attachments).values({ cardId, userId: user.id, url, name, size: String(file.size) }).returning();
  await log(boardId, "update_card", `Menambah lampiran "${name}"`);
  revalidatePath(`/b/${boardId}`);
  return row;
}

export async function deleteAttachment(attachmentId: string, boardId: string) {
  const user = await requireUser();
  idSchema.parse(attachmentId); idSchema.parse(boardId);
  await requireBoardAccess(boardId, user.id);
  await db.delete(attachments).where(eq(attachments.id, attachmentId));
  revalidatePath(`/b/${boardId}`);
}

// ── GLOBAL SEARCH (server, lintas board) ──
export async function searchCards(query: string, opts?: { boardId?: string }) {
  const user = await requireUser();
  const q = query.trim();
  if (!q) return [];
  const [allCards, allLists, allBoards, allWs, wsMembers, bMembers] = await Promise.all([
    db.select().from(cards),
    db.select().from(lists),
    db.select().from(boards),
    db.select().from(workspaces),
    db.select().from(workspaceMembers),
    db.select().from(boardMembers),
  ]);

  const allowedWs = new Set([
    ...allWs.filter((w) => w.ownerId === user.id).map((w) => w.id),
    ...wsMembers.filter((m) => m.userId === user.id).map((m) => m.workspaceId),
  ]);
  const allowedBoardIds = new Set([
    ...allBoards.filter((b) => allowedWs.has(b.workspaceId) || b.visibility === "public").map((b) => b.id),
    ...bMembers.filter((m) => m.userId === user.id).map((m) => m.boardId),
  ]);

  const boardById = new Map(allBoards.map((b) => [b.id, b]));
  const listById = new Map(allLists.map((l) => [l.id, l]));

  const lower = q.toLowerCase();
  const filtered = allCards
    .filter((c) => {
      if (c.isArchived) return false;
      const list = listById.get(c.listId);
      if (!list || list.isArchived) return false;
      if (!allowedBoardIds.has(list.boardId)) return false;
      if (opts?.boardId && list.boardId !== opts.boardId) return false;
      return c.title.toLowerCase().includes(lower) || (c.description ?? "").toLowerCase().includes(lower);
    })
    .slice(0, 20)
    .map((c) => {
      const list = listById.get(c.listId);
      const board = list ? boardById.get(list.boardId) : undefined;
      return {
        ...c,
        boardId: list?.boardId ?? null,
        boardTitle: board?.title ?? "Papan",
        listTitle: list?.title ?? "Daftar",
      };
    });

  return filtered;
}
