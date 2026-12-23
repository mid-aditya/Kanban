import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import * as schema from "../src/db/schema";
import bcrypt from "bcryptjs";
import path from "path";
import fs from "fs";

const dataDir = path.join(process.cwd(), "data");
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });

const client = new PGlite(path.join(dataDir, "kanban"));
const db = drizzle(client, { schema });

async function seed() {
  console.log("Seeding Kanban (kanban.db)...");

  // Clean in dependency order (FK)
  // card_label has no FK cascade via drizzle delete ordering? use raw
  try { await db.execute(`DELETE FROM "card_label"` as any); } catch {}
  try { await db.execute(`DELETE FROM "comment"` as any); } catch {}
  try { await db.execute(`DELETE FROM "checklist_item"` as any); } catch {}
  try { await db.execute(`DELETE FROM "checklist"` as any); } catch {}
  try { await db.execute(`DELETE FROM "card"` as any); } catch {}
  try { await db.execute(`DELETE FROM "label"` as any); } catch {}
  try { await db.execute(`DELETE FROM "list"` as any); } catch {}
  try { await db.execute(`DELETE FROM "activity_log"` as any); } catch {}
  try { await db.execute(`DELETE FROM "board"` as any); } catch {}
  try { await db.execute(`DELETE FROM "workspace_member"` as any); } catch {}
  try { await db.execute(`DELETE FROM "workspace"` as any); } catch {}
  // keep sessions/accounts, but reset demo users
  const demoEmails = ["demo@kanban.local", "galih@kanban.local", "admin@kanban.local"];
  for (const em of demoEmails) {
    try { await db.execute(`DELETE FROM "user" WHERE email = '${em}'` as any); } catch {}
  }

  const pass = await bcrypt.hash("demo1234", 10);

  const [demo] = await db.insert(schema.users).values({
    name: "Demo Kanban", email: "demo@kanban.local", password: pass, image: null,
  }).returning();
  const [galih] = await db.insert(schema.users).values({
    name: "Galih", email: "galih@kanban.local", password: pass,
  }).returning();
  const [admin] = await db.insert(schema.users).values({
    name: "Admin", email: "admin@kanban.local", password: pass,
  }).returning();

  const [ws] = await db.insert(schema.workspaces).values({
    name: "Studio Kanban", description: "Workspace demo untuk mencoba papan, daftar, dan kartu.", ownerId: demo.id,
  }).returning();

  for (const u of [demo, galih, admin]) {
    await db.insert(schema.workspaceMembers).values({
      workspaceId: ws.id, userId: u.id, role: u.id === demo.id ? "admin" : "member",
    });
  }

  const [board] = await db.insert(schema.boards).values({
    workspaceId: ws.id,
    title: "Rilis v2.4: Kanban Studio",
    backgroundColor: "#2C3E35",
    imageThumbUrl: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=400",
    imageFullUrl: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=1600",
    imageLinkHTML: "https://unsplash.com",
    imageUserName: "Unsplash",
    visibility: "private",
  }).returning();

  const labelsData = [
    { name: "Prioritas", color: "#B84A2C" },
    { name: "Desain", color: "#8C6239" },
    { name: "Teknik", color: "#2C3E35" },
    { name: "Konten", color: "#57534E" },
  ];
  const createdLabels: typeof schema.labels.$inferSelect[] = [];
  for (const l of labelsData) {
    const [row] = await db.insert(schema.labels).values({ boardId: board.id, name: l.name, color: l.color }).returning();
    createdLabels.push(row);
  }
  const labelByName = (n: string) => createdLabels.find(l => l.name === n)!;

  const [lTodo] = await db.insert(schema.lists).values({ boardId: board.id, title: "Daftar", position: 1000, wipLimit: null }).returning();
  const [lDoing] = await db.insert(schema.lists).values({ boardId: board.id, title: "Dikerjain", position: 2000, wipLimit: 3 }).returning();
  const [lDone] = await db.insert(schema.lists).values({ boardId: board.id, title: "Selesai", position: 3000, wipLimit: null }).returning();

  const [c1] = await db.insert(schema.cards).values({
    listId: lTodo.id, title: "Sitemap dan wireframe landing", description: "Tentukan struktur landing Kanban: hero studio, alur kerja, fitur, dan catatan teknis.", position: 1000, priority: "medium", coverColor: null, dueDate: new Date(Date.now() + 2 * 86400000),
  }).returning();
  const [c2] = await db.insert(schema.cards).values({
    listId: lTodo.id, title: "Copy landing tanpa AI slop", description: "Tulis dengan suara studio yang lugas dan jujur.", position: 2000, priority: "high", coverColor: "#B84A2C", dueDate: new Date(Date.now() + 1 * 86400000),
  }).returning();
  const [c3] = await db.insert(schema.cards).values({
    listId: lTodo.id, title: "Audit aksesibilitas dan kontras", description: "Cek navigasi keyboard, focus ring, dan kontras WCAG AA.", position: 3000, priority: "low", coverColor: null, dueDate: new Date(Date.now() + 4 * 86400000),
  }).returning();

  const [c4] = await db.insert(schema.cards).values({
    listId: lDoing.id, title: "Board drag & drop presisi", description: "List horizontal dan kartu antar kolom via @hello-pangea/dnd dengan optimistic update.", position: 1000, priority: "urgent", coverColor: null, dueDate: new Date(),
  }).returning();
  const [c5] = await db.insert(schema.cards).values({
    listId: lDoing.id, title: "Card modal: checklist dan komentar", description: "Modal detail kartu: label, prioritas, checklist ber-progress, tanggal, cover, komentar, dan aktivitas.", position: 2000, priority: "high", coverColor: "#2C3E35", dueDate: new Date(Date.now() + 3 * 86400000),
  }).returning();

  const [c6] = await db.insert(schema.cards).values({
    listId: lDone.id, title: "Auth dan PGlite lokal", description: "NextAuth dan Drizzle PGlite file kanban.db tanpa Docker.", position: 1000, priority: "none", isCompleted: true, coverColor: "#2C3E35",
  }).returning();
  const [c7] = await db.insert(schema.cards).values({
    listId: lDone.id, title: "Sistem tema Tactile Studio", description: "Palette stone, charcoal, terracotta dengan mode terang dan gelap.", position: 2000, priority: "none", isCompleted: true,
  }).returning();

  // labels on cards
  await db.insert(schema.cardLabels).values([
    { cardId: c1.id, labelId: labelByName("Desain").id },
    { cardId: c1.id, labelId: labelByName("Teknik").id },
    { cardId: c2.id, labelId: labelByName("Prioritas").id },
    { cardId: c4.id, labelId: labelByName("Teknik").id },
    { cardId: c5.id, labelId: labelByName("Desain").id },
    { cardId: c5.id, labelId: labelByName("Prioritas").id },
  ]);

  // checklists
  const [ch1] = await db.insert(schema.checklists).values({ cardId: c1.id, title: "Checklist rilis", position: 1000 }).returning();
  await db.insert(schema.checklistItems).values([
    { checklistId: ch1.id, title: "Hero workshop selesai", isCompleted: true, position: 1000 },
    { checklistId: ch1.id, title: "Board drag & drop QA", isCompleted: true, position: 2000 },
    { checklistId: ch1.id, title: "Seed akun demo", isCompleted: false, position: 3000 },
    { checklistId: ch1.id, title: "Tulis README Kanban", isCompleted: false, position: 4000 },
  ]);
  const [ch2] = await db.insert(schema.checklists).values({ cardId: c5.id, title: "Modal detail", position: 1000 }).returning();
  await db.insert(schema.checklistItems).values([
    { checklistId: ch2.id, title: "Edit judul & deskripsi inline", isCompleted: true, position: 1000 },
    { checklistId: ch2.id, title: "Label tambah/hapus", isCompleted: true, position: 2000 },
    { checklistId: ch2.id, title: "Tanggal + cover", isCompleted: false, position: 3000 },
  ]);

  // comments
  await db.insert(schema.comments).values([
    { cardId: c1.id, userId: demo.id, text: "Struktur landing baru sudah terpasang di halaman utama." },
    { cardId: c5.id, userId: galih.id, text: "Progress bar checklist sudah dihitung langsung dari jumlah item selesai." },
    { cardId: c6.id, userId: admin.id, text: "PGlite berjalan lokal di Windows tanpa Docker melalui data/kanban.db." },
  ]);

  // activity
  await db.insert(schema.activityLogs).values([
    { boardId: board.id, userId: demo.id, actionType: "create_board", details: `Membuat papan "${board.title}"` },
    { boardId: board.id, userId: galih.id, actionType: "create_card", details: `Menambah kartu "${c1.title}" di Daftar` },
    { boardId: board.id, userId: demo.id, actionType: "add_comment", details: "Menambah komentar di Sitemap & wireframe" },
  ]);

  console.log("\n✅ Seed selesai (kanban.db)");
  console.log("Akun sample — semua password: demo1234");
  console.log("  • demo@kanban.local  / demo1234");
  console.log("  • galih@kanban.local / demo1234");
  console.log("  • admin@kanban.local / demo1234");
  console.log(`Workspace: ${ws.name}  |  Board: ${board.title}  |  Lists: 3  |  Cards: 7`);
  await client.close();
}

seed().catch(async (e) => {
  console.error(e);
  try { await client.close(); } catch {}
  process.exit(1);
});
