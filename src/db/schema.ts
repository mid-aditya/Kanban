import {
  pgTable, uuid, varchar, text, timestamp, boolean, doublePrecision, integer,
  primaryKey, pgEnum, index,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

// ── ENUMS ──
export const visibilityEnum = pgEnum("visibility", ["private", "public"]);
export const memberRoleEnum = pgEnum("member_role", ["admin", "member"]);
export const cardPriorityEnum = pgEnum("card_priority", ["none", "low", "medium", "high", "urgent"]);
export const actionTypeEnum = pgEnum("action_type", [
  "create_board", "update_board", "delete_board",
  "create_list", "update_list", "delete_list", "reorder_list",
  "create_card", "update_card", "delete_card", "move_card",
  "add_comment", "add_checklist", "update_checklist",
  "add_label", "add_member",
]);

// ── USERS (NextAuth compatible) ──
export const users = pgTable("user", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: varchar("name", { length: 255 }),
  email: varchar("email", { length: 255 }).notNull().unique(),
  emailVerified: timestamp("emailVerified", { mode: "date" }),
  image: text("image"),
  password: varchar("password", { length: 255 }), // for Credentials
  createdAt: timestamp("created_at", { mode: "date" }).defaultNow().notNull(),
});

export const accounts = pgTable("account", {
  userId: uuid("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
  type: varchar("type", { length: 255 }).notNull(),
  provider: varchar("provider", { length: 255 }).notNull(),
  providerAccountId: varchar("providerAccountId", { length: 255 }).notNull(),
  refresh_token: text("refresh_token"),
  access_token: text("access_token"),
  expires_at: timestamp("expires_at", { mode: "date" }),
  token_type: varchar("token_type", { length: 255 }),
  scope: varchar("scope", { length: 255 }),
  id_token: text("id_token"),
  session_state: varchar("session_state", { length: 255 }),
}, (t) => ({ pk: primaryKey({ columns: [t.provider, t.providerAccountId] }) }));

export const sessions = pgTable("session", {
  sessionToken: varchar("sessionToken", { length: 255 }).primaryKey(),
  userId: uuid("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
  expires: timestamp("expires", { mode: "date" }).notNull(),
});

export const verificationTokens = pgTable("verificationToken", {
  identifier: varchar("identifier", { length: 255 }).notNull(),
  token: varchar("token", { length: 255 }).notNull(),
  expires: timestamp("expires", { mode: "date" }).notNull(),
}, (t) => ({ pk: primaryKey({ columns: [t.identifier, t.token] }) }));

// ── WORKSPACE ──
export const workspaces = pgTable("workspace", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  ownerId: uuid("owner_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at", { mode: "date" }).defaultNow().notNull(),
});

export const workspaceMembers = pgTable("workspace_member", {
  workspaceId: uuid("workspace_id").notNull().references(() => workspaces.id, { onDelete: "cascade" }),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  role: memberRoleEnum("role").default("member").notNull(),
  createdAt: timestamp("created_at", { mode: "date" }).defaultNow().notNull(),
}, (t) => ({ pk: primaryKey({ columns: [t.workspaceId, t.userId] }) }));

// ── BOARD ──
export const boards = pgTable("board", {
  id: uuid("id").primaryKey().defaultRandom(),
  workspaceId: uuid("workspace_id").notNull().references(() => workspaces.id, { onDelete: "cascade" }),
  title: varchar("title", { length: 255 }).notNull(),
  imageId: varchar("image_id", { length: 255 }),
  imageThumbUrl: text("image_thumb_url"),
  imageFullUrl: text("image_full_url"),
  imageLinkHTML: text("image_link_html"),
  imageUserName: varchar("image_user_name", { length: 255 }),
  backgroundColor: varchar("background_color", { length: 32 }),
  visibility: visibilityEnum("visibility").default("private").notNull(),
  isStarred: boolean("is_starred").default(false).notNull(),
  isArchived: boolean("is_archived").default(false).notNull(),
  createdAt: timestamp("created_at", { mode: "date" }).defaultNow().notNull(),
}, (t) => ({ workspaceIdx: index("board_workspace_idx").on(t.workspaceId) }));

// ── LIST ──
export const lists = pgTable("list", {
  id: uuid("id").primaryKey().defaultRandom(),
  boardId: uuid("board_id").notNull().references(() => boards.id, { onDelete: "cascade" }),
  title: varchar("title", { length: 255 }).notNull(),
  position: doublePrecision("position").notNull(),
  wipLimit: integer("wip_limit"),
  isArchived: boolean("is_archived").default(false).notNull(),
  createdAt: timestamp("created_at", { mode: "date" }).defaultNow().notNull(),
}, (t) => ({ boardIdx: index("list_board_idx").on(t.boardId) }));

// ── CARD ──
export const cards = pgTable("card", {
  id: uuid("id").primaryKey().defaultRandom(),
  listId: uuid("list_id").notNull().references(() => lists.id, { onDelete: "cascade" }),
  title: varchar("title", { length: 255 }).notNull(),
  description: text("description"),
  position: doublePrecision("position").notNull(),
  dueDate: timestamp("due_date", { mode: "date" }),
  isCompleted: boolean("is_completed").default(false).notNull(),
  priority: cardPriorityEnum("priority").default("none").notNull(),
  coverColor: varchar("cover_color", { length: 20 }),
  isArchived: boolean("is_archived").default(false).notNull(),
  createdAt: timestamp("created_at", { mode: "date" }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { mode: "date" }).defaultNow().notNull(),
}, (t) => ({ listIdx: index("card_list_idx").on(t.listId) }));

// ── LABEL ──
export const labels = pgTable("label", {
  id: uuid("id").primaryKey().defaultRandom(),
  boardId: uuid("board_id").notNull().references(() => boards.id, { onDelete: "cascade" }),
  name: varchar("name", { length: 100 }),
  color: varchar("color", { length: 20 }).notNull(), // e.g. #61bd4f
}, (t) => ({ boardIdx: index("label_board_idx").on(t.boardId) }));

export const cardLabels = pgTable("card_label", {
  cardId: uuid("card_id").notNull().references(() => cards.id, { onDelete: "cascade" }),
  labelId: uuid("label_id").notNull().references(() => labels.id, { onDelete: "cascade" }),
}, (t) => ({ pk: primaryKey({ columns: [t.cardId, t.labelId] }) }));

// ── CHECKLIST ──
export const checklists = pgTable("checklist", {
  id: uuid("id").primaryKey().defaultRandom(),
  cardId: uuid("card_id").notNull().references(() => cards.id, { onDelete: "cascade" }),
  title: varchar("title", { length: 255 }).notNull(),
  position: doublePrecision("position").notNull(),
});

export const checklistItems = pgTable("checklist_item", {
  id: uuid("id").primaryKey().defaultRandom(),
  checklistId: uuid("checklist_id").notNull().references(() => checklists.id, { onDelete: "cascade" }),
  title: varchar("title", { length: 255 }).notNull(),
  isCompleted: boolean("is_completed").default(false).notNull(),
  position: doublePrecision("position").notNull(),
});

// ── COMMENT ──
export const comments = pgTable("comment", {
  id: uuid("id").primaryKey().defaultRandom(),
  cardId: uuid("card_id").notNull().references(() => cards.id, { onDelete: "cascade" }),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  text: text("text").notNull(),
  createdAt: timestamp("created_at", { mode: "date" }).defaultNow().notNull(),
}, (t) => ({ cardIdx: index("comment_card_idx").on(t.cardId) }));

// ── ACTIVITY LOG ──
export const activityLogs = pgTable("activity_log", {
  id: uuid("id").primaryKey().defaultRandom(),
  boardId: uuid("board_id").notNull().references(() => boards.id, { onDelete: "cascade" }),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  actionType: actionTypeEnum("action_type").notNull(),
  details: text("details"),
  createdAt: timestamp("created_at", { mode: "date" }).defaultNow().notNull(),
}, (t) => ({ boardIdx: index("activity_board_idx").on(t.boardId) }));

// ── CARD MEMBER (assignee) ──
export const cardMembers = pgTable("card_member", {
  cardId: uuid("card_id").notNull().references(() => cards.id, { onDelete: "cascade" }),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
}, (t) => ({ pk: primaryKey({ columns: [t.cardId, t.userId] }) }));

// ── BOARD MEMBER ──
export const boardMembers = pgTable("board_member", {
  boardId: uuid("board_id").notNull().references(() => boards.id, { onDelete: "cascade" }),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  role: memberRoleEnum("role").default("member").notNull(),
}, (t) => ({ pk: primaryKey({ columns: [t.boardId, t.userId] }) }));

// ── ATTACHMENT ──
export const attachments = pgTable("attachment", {
  id: uuid("id").primaryKey().defaultRandom(),
  cardId: uuid("card_id").notNull().references(() => cards.id, { onDelete: "cascade" }),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  url: text("url").notNull(),
  name: varchar("name", { length: 255 }).notNull(),
  size: varchar("size", { length: 32 }),
  createdAt: timestamp("created_at", { mode: "date" }).defaultNow().notNull(),
}, (t) => ({ cardIdx: index("attachment_card_idx").on(t.cardId) }));

// ── RELATIONS ──
export const usersRelations = relations(users, ({ many }) => ({
  workspaces: many(workspaces),
  comments: many(comments),
}));

export const workspacesRelations = relations(workspaces, ({ one, many }) => ({
  owner: one(users, { fields: [workspaces.ownerId], references: [users.id] }),
  members: many(workspaceMembers),
  boards: many(boards),
}));

export const boardsRelations = relations(boards, ({ one, many }) => ({
  workspace: one(workspaces, { fields: [boards.workspaceId], references: [workspaces.id] }),
  lists: many(lists),
  labels: many(labels),
  activities: many(activityLogs),
}));

export const listsRelations = relations(lists, ({ one, many }) => ({
  board: one(boards, { fields: [lists.boardId], references: [boards.id] }),
  cards: many(cards),
}));

export const cardsRelations = relations(cards, ({ one, many }) => ({
  list: one(lists, { fields: [cards.listId], references: [lists.id] }),
  cardLabels: many(cardLabels),
  checklists: many(checklists),
  comments: many(comments),
}));

export const labelsRelations = relations(labels, ({ one, many }) => ({
  board: one(boards, { fields: [labels.boardId], references: [boards.id] }),
  cardLabels: many(cardLabels),
}));
