"use server";
import { db } from "@/db";
import { labels, cardLabels, checklists, checklistItems, comments, activityLogs, cardMembers, boardMembers, attachments, users, workspaces, workspaceMembers, boards, cards, lists } from "@/db/schema";
import { requireUser } from "@/lib/auth-helpers";
import { eq, ilike } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { sql } from "drizzle-orm";

async function log(boardId: string, actionType: any, details: string) {
  try {
    const user = await requireUser();
    await db.insert(activityLogs).values({ boardId, userId: user.id, actionType, details });
  } catch {}
}

// ── LABELS ──
export async function createLabel(boardId: string, name: string, color: string) {
  await requireUser();
  const [row] = await db.insert(labels).values({ boardId, name: name || null, color }).returning();
  await log(boardId, "add_label", `Membuat label "${name || color}"`);
  revalidatePath(`/b/${boardId}`);
  return row;
}

export async function toggleCardLabel(cardId: string, labelId: string, boardId: string) {
  await requireUser();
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
  await requireUser();
  const existing = await db.select().from(checklists).where(eq(checklists.cardId, cardId));
  const pos = existing.length ? Math.max(...existing.map((c) => c.position)) + 1000 : 1000;
  const [row] = await db.insert(checklists).values({ cardId, title, position: pos }).returning();
  await log(boardId, "add_checklist", `Menambah checklist "${title}"`);
  revalidatePath(`/b/${boardId}`);
  return row;
}

export async function addChecklistItem(checklistId: string, boardId: string, title: string) {
  await requireUser();
  const existing = await db.select().from(checklistItems).where(eq(checklistItems.checklistId, checklistId));
  const pos = existing.length ? Math.max(...existing.map((c) => c.position)) + 1000 : 1000;
  const [row] = await db.insert(checklistItems).values({ checklistId, title, position: pos }).returning();
  await log(boardId, "update_checklist", `Menambah item "${title}"`);
  revalidatePath(`/b/${boardId}`);
  return row;
}

export async function toggleChecklistItem(itemId: string, boardId: string, isCompleted: boolean) {
  await requireUser();
  await db.update(checklistItems).set({ isCompleted }).where(eq(checklistItems.id, itemId));
  await log(boardId, "update_checklist", isCompleted ? "Mencentang item" : "Membuka item");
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
  await log(boardId, "update_checklist", "Menghapus checklist");
  revalidatePath(`/b/${boardId}`);
}

// ── COMMENTS ──
export async function addComment(cardId: string, boardId: string, text: string) {
  const user = await requireUser();
  if (!text.trim()) throw new Error("Empty");
  const [row] = await db.insert(comments).values({ cardId, userId: user.id, text: text.trim() }).returning();
  await db.insert(activityLogs).values({ boardId, userId: user.id, actionType: "add_comment", details: text.slice(0, 120) });
  revalidatePath(`/b/${boardId}`);
  return row;
}

// ── CARD MEMBERS ──
export async function toggleCardMember(cardId: string, memberUserId: string, boardId: string) {
  await requireUser();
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
  await requireUser();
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
  const [user] = await db.select().from(users).where(eq(users.email, email.trim().toLowerCase())).limit(1);
  if (!user) throw new Error("User dengan email tersebut tidak ditemukan — minta mereka daftar dulu");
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
  const [user] = await db.select().from(users).where(eq(users.email, email.trim().toLowerCase())).limit(1);
  if (!user) throw new Error("User tidak ditemukan — minta mereka daftar dulu");
  const existing = await db.select().from(workspaceMembers).where(eq(workspaceMembers.workspaceId, workspaceId));
  if (existing.some((m) => m.userId === user.id)) throw new Error("Sudah menjadi anggota workspace");
  await db.insert(workspaceMembers).values({ workspaceId, userId: user.id, role: "member" });
  revalidatePath("/boards");
  return user;
}

// ── ATTACHMENTS (link) ──
export async function addAttachment(cardId: string, boardId: string, url: string, name: string) {
  const user = await requireUser();
  if (!url.trim() || !name.trim()) throw new Error("URL dan nama wajib");
  // validate URL
  try { new URL(url); } catch { throw new Error("URL tidak valid"); }
  const [row] = await db.insert(attachments).values({ cardId, userId: user.id, url: url.trim(), name: name.trim() }).returning();
  await log(boardId, "update_card", `Menambah lampiran "${name.trim()}"`);
  revalidatePath(`/b/${boardId}`);
  return row;
}

export async function deleteAttachment(attachmentId: string, boardId: string) {
  await requireUser();
  await db.delete(attachments).where(eq(attachments.id, attachmentId));
  revalidatePath(`/b/${boardId}`);
}

// ── GLOBAL SEARCH (server, lintas board) ──
export async function searchCards(query: string, opts?: { boardId?: string }) {
  await requireUser();
  const q = query.trim();
  if (!q) return [];
  // For PGlite, ilike works; fallback to simple in-memory filter if needed
  // Search in cards title/description
  const allCards = await db.select().from(cards);
  const lower = q.toLowerCase();
  let filtered = allCards.filter((c) => !c.isArchived && (c.title.toLowerCase().includes(lower) || (c.description ?? "").toLowerCase().includes(lower)));
  if (opts?.boardId) {
    const boardLists = await db.select().from(lists).where(eq(lists.boardId, opts.boardId));
    const listIds = new Set(boardLists.map((l) => l.id));
    filtered = filtered.filter((c) => listIds.has(c.listId));
  }
  return filtered.slice(0, 20);
}
