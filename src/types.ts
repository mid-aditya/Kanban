import type { boards, lists, cards, labels, checklists, checklistItems, comments, activityLogs } from "@/db/schema";

export type Board = typeof boards.$inferSelect;
export type List = typeof lists.$inferSelect & { cards: CardWithExtras[] };
export type Card = typeof cards.$inferSelect;
export type Label = typeof labels.$inferSelect;
export type Checklist = typeof checklists.$inferSelect & { items: ChecklistItem[] };
export type ChecklistItem = typeof checklistItems.$inferSelect;
export type Comment = typeof comments.$inferSelect & { user?: { name: string | null; image: string | null } | null };
export type Activity = typeof activityLogs.$inferSelect;

export type CardWithExtras = Card & {
  labels: Label[];
  checklists: Checklist[];
  comments: Comment[];
};

export type ListWithCards = List;

export type BoardWithLists = Board & { lists: ListWithCards[] };
