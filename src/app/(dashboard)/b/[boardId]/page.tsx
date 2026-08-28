import { db } from "@/db";
import { boards, lists, cards, labels, cardLabels, checklists, checklistItems, comments, activityLogs, users } from "@/db/schema";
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

  // checklists
  const checklistRows = flatCards.length
    ? (await Promise.all(flatCards.map((c) => db.select().from(checklists).where(eq(checklists.cardId, c.id))))).flat()
    : [];
  const checklistItemRows = checklistRows.length
    ? (await Promise.all(checklistRows.map((ch) => db.select().from(checklistItems).where(eq(checklistItems.checklistId, ch.id)).orderBy(asc(checklistItems.position))))).flat()
    : [];

  const commentRows = flatCards.length
    ? (await Promise.all(flatCards.map((c) => db.select().from(comments).where(eq(comments.cardId, c.id)).orderBy(asc(comments.createdAt))))).flat()
    : [];

  // attach user to comments
  const userMap = new Map<string, { name: string | null; image: string | null }>();
  if (commentRows.length) {
    const uRows = await db.select().from(users);
    for (const u of uRows) userMap.set(u.id, { name: u.name, image: u.image });
  }

  const activityRows = await db.select().from(activityLogs).where(eq(activityLogs.boardId, boardId)).orderBy(asc(activityLogs.createdAt));

  // shape for client
  const listsWithCards = listsRows.map((l) => {
    const lc = flatCards.filter((c) => c.listId === l.id).map((c) => {
      const cLabels = cardLabelsRows.filter((cl) => cl.cardId === c.id).map((cl) => labelsRows.find((lb) => lb.id === cl.labelId)!).filter(Boolean);
      const cChecklists = checklistRows
        .filter((ch) => ch.cardId === c.id)
        .map((ch) => ({ ...ch, items: checklistItemRows.filter((it) => it.checklistId === ch.id) }));
      const cComments = commentRows.filter((cm) => cm.cardId === c.id).map((cm) => ({ ...cm, user: userMap.get(cm.userId) ?? null }));
      return { ...c, labels: cLabels, checklists: cChecklists, comments: cComments };
    });
    return { ...l, cards: lc };
  });

  return (
    <BoardCanvas
      board={board}
      lists={listsWithCards as any}
      labels={labelsRows as any}
      activities={activityRows as any}
    />
  );
}
