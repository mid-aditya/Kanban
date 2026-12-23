"use server";
import { db } from "@/db";
import { boards, activityLogs, lists, cards, labels, cardLabels } from "@/db/schema";
import { requireUser } from "@/lib/auth-helpers";
import { eq, asc } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { boardTitleSchema, boardBackgroundColorSchema, idSchema } from "@/lib/validators";
import { requireWorkspaceAccess, requireBoardAccess } from "@/lib/access";
import { BOARD_TEMPLATES } from "@/lib/templates";
import { z } from "zod";

export async function createBoard(data: {
  workspaceId: string;
  title: string;
  backgroundColor?: string | null;
  imageId?: string;
  imageThumbUrl?: string;
  imageFullUrl?: string;
  imageLinkHTML?: string;
  imageUserName?: string;
}) {
  const user = await requireUser();
  idSchema.parse(data.workspaceId);
  const title = boardTitleSchema.parse(data.title);
  const backgroundColor = data.backgroundColor ? boardBackgroundColorSchema.parse(data.backgroundColor) : null;
  await requireWorkspaceAccess(data.workspaceId, user.id);
  const [board] = await db.insert(boards).values({
    workspaceId: data.workspaceId,
    title,
    backgroundColor: backgroundColor || null,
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
    details: `Membuat papan "${board.title}"`,
  });
  revalidatePath("/boards");
  return board;
}

export async function createBoardFromTemplate(workspaceId: string, templateId: string, customTitle?: string) {
  const user = await requireUser();
  idSchema.parse(workspaceId);
  await requireWorkspaceAccess(workspaceId, user.id);

  const template = BOARD_TEMPLATES.find((t) => t.id === templateId);
  if (!template) throw new Error("Template tidak ditemukan");

  const title = boardTitleSchema.parse(customTitle?.trim() || template.name);

  const [board] = await db.insert(boards).values({
    workspaceId,
    title,
    backgroundColor: template.backgroundColor,
    visibility: "private",
  }).returning();

  const labelMap = new Map<string, string>();
  for (const lb of template.labels) {
    const [created] = await db.insert(labels).values({
      boardId: board.id,
      name: lb.name,
      color: lb.color,
    }).returning();
    labelMap.set(lb.name, created.id);
  }

  for (let li = 0; li < template.lists.length; li++) {
    const listTpl = template.lists[li];
    const [createdList] = await db.insert(lists).values({
      boardId: board.id,
      title: listTpl.title,
      position: (li + 1) * 1000,
      wipLimit: listTpl.wipLimit,
    }).returning();

    for (let ci = 0; ci < listTpl.cards.length; ci++) {
      const cardTpl = listTpl.cards[ci];
      const [createdCard] = await db.insert(cards).values({
        listId: createdList.id,
        title: cardTpl.title,
        description: cardTpl.description ?? null,
        priority: cardTpl.priority ?? "none",
        position: (ci + 1) * 1000,
      }).returning();

      if (cardTpl.labelNames?.length) {
        for (const lname of cardTpl.labelNames) {
          const lid = labelMap.get(lname);
          if (lid) {
            await db.insert(cardLabels).values({ cardId: createdCard.id, labelId: lid });
          }
        }
      }
    }
  }

  await db.insert(activityLogs).values({
    boardId: board.id,
    userId: user.id,
    actionType: "create_board",
    details: `Membuat papan "${board.title}" dari template "${template.name}"`,
  });

  revalidatePath("/boards");
  revalidatePath("/templates");
  return board;
}

export async function updateBoardBackground(
  boardId: string,
  data: { backgroundColor?: string | null; imageThumbUrl?: string | null; imageFullUrl?: string | null }
) {
  const user = await requireUser();
  idSchema.parse(boardId);
  await requireBoardAccess(boardId, user.id);

  const cleanColor = data.backgroundColor ? boardBackgroundColorSchema.parse(data.backgroundColor) : null;
  await db.update(boards).set({
    backgroundColor: cleanColor || null,
    imageThumbUrl: data.imageThumbUrl ?? null,
    imageFullUrl: data.imageFullUrl ?? null,
  }).where(eq(boards.id, boardId));

  await db.insert(activityLogs).values({
    boardId,
    userId: user.id,
    actionType: "update_board",
    details: "Mengubah latar papan",
  });
  revalidatePath(`/b/${boardId}`);
  revalidatePath("/boards");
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
  const user = await requireUser();
  idSchema.parse(boardId);
  await requireBoardAccess(boardId, user.id);
  await db.delete(boards).where(eq(boards.id, boardId));
  revalidatePath("/boards");
}

export async function archiveBoard(boardId: string, archived: boolean) {
  const user = await requireUser();
  idSchema.parse(boardId);
  await requireBoardAccess(boardId, user.id);
  await db.update(boards).set({ isArchived: archived }).where(eq(boards.id, boardId));
  await db.insert(activityLogs).values({
    boardId,
    userId: user.id,
    actionType: archived ? "delete_board" : "update_board",
    details: archived ? "Mengarsipkan papan" : "Membuka arsip papan",
  });
  revalidatePath("/boards");
}

export async function toggleStarBoard(boardId: string) {
  const user = await requireUser();
  idSchema.parse(boardId);
  await requireBoardAccess(boardId, user.id);
  const [b] = await db.select().from(boards).where(eq(boards.id, boardId)).limit(1);
  if (!b) throw new Error("Papan tidak ditemukan");
  await db.update(boards).set({ isStarred: !b.isStarred }).where(eq(boards.id, boardId));
  await db.insert(activityLogs).values({
    boardId,
    userId: user.id,
    actionType: "update_board",
    details: !b.isStarred ? "Menandai bintang" : "Menghapus bintang",
  });
  revalidatePath("/boards");
}

export async function updateBoardTitle(boardId: string, title: string) {
  const user = await requireUser();
  idSchema.parse(boardId);
  const clean = boardTitleSchema.parse(title);
  await requireBoardAccess(boardId, user.id);
  await db.update(boards).set({ title: clean }).where(eq(boards.id, boardId));
  await db.insert(activityLogs).values({
    boardId,
    userId: user.id,
    actionType: "update_board",
    details: `Mengganti judul menjadi "${clean}"`,
  });
  revalidatePath(`/b/${boardId}`);
  revalidatePath("/boards");
}

export async function setBoardVisibility(boardId: string, visibility: "private" | "public") {
  const user = await requireUser();
  idSchema.parse(boardId);
  await requireBoardAccess(boardId, user.id);
  z.enum(["private", "public"]).parse(visibility);
  await db.update(boards).set({ visibility }).where(eq(boards.id, boardId));
  await db.insert(activityLogs).values({
    boardId,
    userId: user.id,
    actionType: "update_board",
    details: visibility === "public" ? "Mengubah papan menjadi publik" : "Mengubah papan menjadi privat",
  });
  revalidatePath(`/b/${boardId}`);
  revalidatePath("/boards");
}

export async function copyBoard(boardId: string) {
  const user = await requireUser();
  idSchema.parse(boardId);
  await requireBoardAccess(boardId, user.id);
  const [src] = await db.select().from(boards).where(eq(boards.id, boardId)).limit(1);
  if (!src) throw new Error("Papan tidak ditemukan");
  const [copy] = await db.insert(boards).values({
    workspaceId: src.workspaceId,
    title: `${src.title} (salinan)`,
    backgroundColor: src.backgroundColor,
    imageThumbUrl: src.imageThumbUrl,
    imageFullUrl: src.imageFullUrl,
    imageLinkHTML: src.imageLinkHTML,
    imageUserName: src.imageUserName,
    visibility: src.visibility,
  }).returning();

  const srcLabels = await db.select().from(labels).where(eq(labels.boardId, boardId));
  const labelMap = new Map<string, string>();
  for (const lb of srcLabels) {
    const [nl] = await db.insert(labels).values({ boardId: copy.id, name: lb.name, color: lb.color }).returning();
    labelMap.set(lb.id, nl.id);
  }
  const srcLists = await db.select().from(lists).where(eq(lists.boardId, boardId));
  for (const l of srcLists) {
    const [nl] = await db.insert(lists).values({
      boardId: copy.id,
      title: l.title,
      position: l.position,
      wipLimit: l.wipLimit,
    }).returning();
    const srcCards = await db.select().from(cards).where(eq(cards.listId, l.id));
    for (const c of srcCards) {
      await db.insert(cards).values({
        listId: nl.id,
        title: c.title,
        description: c.description,
        position: c.position,
        dueDate: c.dueDate,
        isCompleted: c.isCompleted,
        priority: c.priority,
        coverColor: c.coverColor,
      });
    }
  }
  await db.insert(activityLogs).values({
    boardId: copy.id,
    userId: user.id,
    actionType: "create_board",
    details: `Menyalin dari "${src.title}"`,
  });
  revalidatePath("/boards");
  return copy;
}
