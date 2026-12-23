import { db } from "@/db";
import {
  boards,
  lists,
  cards,
  labels,
  cardLabels,
  checklists,
  checklistItems,
  comments,
  activityLogs,
  users,
  cardMembers,
  attachments,
  boardMembers,
  workspaceMembers,
  workspaces,
} from "@/db/schema";
import { eq, asc, inArray } from "drizzle-orm";
import { notFound, redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { hasBoardAccess } from "@/lib/access";
import { BoardCanvas } from "@/components/board/board-canvas";

export const dynamic = "force-dynamic";

export default async function BoardPage({ params }: { params: Promise<{ boardId: string }> }) {
  const session = await getServerSession(authOptions);
  if (!session?.user) redirect("/login");
  const userId = (session.user as any).id as string;

  const { boardId } = await params;
  const [board] = await db.select().from(boards).where(eq(boards.id, boardId)).limit(1);
  if (!board) notFound();
  if (!(await hasBoardAccess(userId, boardId))) notFound();

  const [listsRows, labelsRows, activityRows] = await Promise.all([
    db.select().from(lists).where(eq(lists.boardId, boardId)).orderBy(asc(lists.position)),
    db.select().from(labels).where(eq(labels.boardId, boardId)),
    db.select().from(activityLogs).where(eq(activityLogs.boardId, boardId)).orderBy(asc(activityLogs.createdAt)),
  ]);

  const listIds = listsRows.map((l) => l.id);
  const flatCards = listIds.length
    ? await db.select().from(cards).where(inArray(cards.listId, listIds)).orderBy(asc(cards.position))
    : [];
  const cardIds = flatCards.map((c) => c.id);

  const [cardLabelsRows, checklistRows, commentRows, cardMembersRows, attachmentRows] = cardIds.length
    ? await Promise.all([
        db.select().from(cardLabels).where(inArray(cardLabels.cardId, cardIds)),
        db.select().from(checklists).where(inArray(checklists.cardId, cardIds)),
        db.select().from(comments).where(inArray(comments.cardId, cardIds)),
        db.select().from(cardMembers).where(inArray(cardMembers.cardId, cardIds)),
        db.select().from(attachments).where(inArray(attachments.cardId, cardIds)),
      ])
    : ([[], [], [], [], []] as const);

  (commentRows as typeof comments.$inferSelect[]).sort(
    (a, b) => +new Date(a.createdAt) - +new Date(b.createdAt)
  );

  const checklistIds = (checklistRows as typeof checklists.$inferSelect[]).map((ch) => ch.id);
  const checklistItemRows = checklistIds.length
    ? await db
        .select()
        .from(checklistItems)
        .where(inArray(checklistItems.checklistId, checklistIds))
        .then((rows) => rows.sort((a, b) => a.position - b.position))
    : [];

  const allUsers = await db.select().from(users);
  const userById = new Map(allUsers.map((u) => [u.id, u]));
  const userMapForComments = new Map(allUsers.map((u) => [u.id, { name: u.name, image: u.image }]));

  const listsWithCards = listsRows.map((l) => {
    const lc = flatCards
      .filter((c) => c.listId === l.id)
      .map((c) => {
        const cLabels = (cardLabelsRows as typeof cardLabels.$inferSelect[])
          .filter((cl) => cl.cardId === c.id)
          .map((cl) => (labelsRows as typeof labels.$inferSelect[]).find((lb) => lb.id === cl.labelId)!)
          .filter(Boolean);
        const cChecklists = (checklistRows as typeof checklists.$inferSelect[])
          .filter((ch) => ch.cardId === c.id)
          .map((ch) => ({ ...ch, items: checklistItemRows.filter((it) => it.checklistId === ch.id) }));
        const cComments = (commentRows as typeof comments.$inferSelect[])
          .filter((cm) => cm.cardId === c.id)
          .map((cm) => ({ ...cm, user: userMapForComments.get(cm.userId) ?? null }));
        const cMembers = (cardMembersRows as typeof cardMembers.$inferSelect[])
          .filter((m) => m.cardId === c.id)
          .map((m) => userById.get(m.userId)!)
          .filter(Boolean)
          .map((u) => ({ id: u.id, name: u.name, image: u.image, email: u.email }));
        const cAttachments = (attachmentRows as typeof attachments.$inferSelect[]).filter(
          (a) => a.cardId === c.id
        );
        return {
          ...c,
          labels: cLabels,
          checklists: cChecklists,
          comments: cComments,
          members: cMembers,
          attachments: cAttachments,
        };
      });
    return { ...l, cards: lc };
  });

  const [bmRows, wsMembers, [wsRow]] = await Promise.all([
    db.select().from(boardMembers).where(eq(boardMembers.boardId, boardId)),
    db.select().from(workspaceMembers).where(eq(workspaceMembers.workspaceId, board.workspaceId)),
    db.select().from(workspaces).where(eq(workspaces.id, board.workspaceId)).limit(1),
  ]);
  const memberIds = new Set<string>([wsRow?.ownerId].filter(Boolean) as string[]);
  for (const m of bmRows) memberIds.add(m.userId as string);
  for (const m of wsMembers) memberIds.add(m.userId as string);
  const boardMembersList = allUsers
    .filter((u) => memberIds.has(u.id))
    .map((u) => ({ id: u.id, name: u.name, image: u.image, email: u.email }));

  return (
    <BoardCanvas
      board={board}
      lists={listsWithCards as any}
      labels={labelsRows as any}
      activities={[...activityRows].reverse() as any}
      boardMembers={boardMembersList as any}
      currentUserId={userId}
    />
  );
}
