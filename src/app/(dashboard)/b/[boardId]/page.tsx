import { db } from "@/db";
import { boards, lists, cards, labels, cardLabels, checklists, checklistItems, comments, activityLogs, users, cardMembers, attachments } from "@/db/schema";
import { eq, asc } from "drizzle-orm";
import { notFound } from "next/navigation";
import { BoardCanvas } from "@/components/board/board-canvas";

export default async function BoardPage({ params }: { params: Promise<{ boardId: string }> }) {
  const { boardId } = await params;
  const [board] = await db.select().from(boards).where(eq(boards.id, boardId)).limit(1);
  if (!board) notFound();

  const listsRows = await db.select().from(lists).where(eq(lists.boardId, boardId)).orderBy(asc(lists.position));
  const cardsRows = listsRows.length
    ? await Promise.all(listsRows.map((l) => db.select().from(cards).where(eq(cards.listId, l.id)).orderBy(asc(cards.position))))
    : [];
  const flatCards = cardsRows.flat();

  const labelsRows = await db.select().from(labels).where(eq(labels.boardId, boardId));
  const cardLabelsRows = flatCards.length ? await db.select().from(cardLabels) : [];

  const checklistRows = flatCards.length
    ? (await Promise.all(flatCards.map((c) => db.select().from(checklists).where(eq(checklists.cardId, c.id))))).flat()
    : [];
  const checklistItemRows = checklistRows.length
    ? (await Promise.all(checklistRows.map((ch) => db.select().from(checklistItems).where(eq(checklistItems.checklistId, ch.id)).orderBy(asc(checklistItems.position))))).flat()
    : [];

  const commentRows = flatCards.length
    ? (await Promise.all(flatCards.map((c) => db.select().from(comments).where(eq(comments.cardId, c.id)).orderBy(asc(comments.createdAt))))).flat()
    : [];

  const userMap = new Map<string, { name: string | null; image: string | null }>();
  if (commentRows.length) {
    const uRows = await db.select().from(users);
    for (const u of uRows) userMap.set(u.id, { name: u.name, image: u.image });
  }

  // members per card
  const cardMembersRows = flatCards.length ? await db.select().from(cardMembers) : [];
  const allUsers = await db.select().from(users);
  const userById = new Map(allUsers.map((u) => [u.id, u]));

  // attachments per card
  const attachmentRows = flatCards.length ? await db.select().from(attachments) : [];

  const activityRows = await db.select().from(activityLogs).where(eq(activityLogs.boardId, boardId)).orderBy(asc(activityLogs.createdAt));

  const listsWithCards = listsRows.map((l) => {
    const lc = flatCards.filter((c) => c.listId === l.id).map((c) => {
      const cLabels = cardLabelsRows.filter((cl) => cl.cardId === c.id).map((cl) => labelsRows.find((lb) => lb.id === cl.labelId)!).filter(Boolean);
      const cChecklists = checklistRows.filter((ch) => ch.cardId === c.id).map((ch) => ({ ...ch, items: checklistItemRows.filter((it) => it.checklistId === ch.id) }));
      const cComments = commentRows.filter((cm) => cm.cardId === c.id).map((cm) => ({ ...cm, user: userMap.get(cm.userId) ?? null }));
      const cMembers = cardMembersRows.filter((m) => m.cardId === c.id).map((m) => userById.get(m.userId)!).filter(Boolean).map((u) => ({ id: u.id, name: u.name, image: u.image, email: u.email }));
      const cAttachments = attachmentRows.filter((a) => a.cardId === c.id);
      return { ...c, labels: cLabels, checklists: cChecklists, comments: cComments, members: cMembers, attachments: cAttachments };
    });
    return { ...l, cards: lc };
  });

  // board members = boardMembers + workspaceMembers + owner
  const { boardMembers, workspaceMembers: wsm, workspaces } = await import("@/db/schema");
  const bmRows = await db.select().from(boardMembers).where(eq(boardMembers.boardId, boardId));
  const wsMembers = await db.select().from(wsm).where(eq(wsm.workspaceId, board.workspaceId));
  const [ws] = await db.select().from(workspaces).where(eq(workspaces.id, board.workspaceId)).limit(1);
  const memberIds = new Set<string>([ws?.ownerId].filter(Boolean) as string[]);
  for (const m of bmRows) memberIds.add(m.userId as string);
  for (const m of wsMembers) memberIds.add(m.userId as string);
  const boardMembersList = allUsers.filter((u) => memberIds.has(u.id)).map((u) => ({ id: u.id, name: u.name, image: u.image, email: u.email }));

  return (
    <BoardCanvas
      board={board}
      lists={listsWithCards as any}
      labels={labelsRows as any}
      activities={activityRows as any}
      boardMembers={boardMembersList as any}
    />
  );
}
