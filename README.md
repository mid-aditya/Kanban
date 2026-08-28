# Trello Clone 1:1 — Next.js 15 + Drizzle + PostgreSQL

Klon presisi Trello: Board → List → Card, drag & drop smooth, modal kartu lengkap, filter, cover, checklist.

## Stack (sesuai spek)
- **Next.js 15 App Router + React 18 + TypeScript + Tailwind**
- **Drizzle ORM + PostgreSQL (pg)** — TANPA Prisma
- **@hello-pangea/dnd** — drag List & Card (horizontal + antar-kolom)
- **Zustand + TanStack Query**
- **NextAuth v4 + @auth/drizzle-adapter** — Google OAuth & Credentials (bcryptjs)
- **Shadcn UI + Lucide React** — gaya Trello `#0079bf` / `#f1f2f4`

## Struktur 5 Tahap — Semua Selesai

### Tahap 1 — Schema & Auth
- `src/db/schema.ts` — 14 tabel: `user/account/session/verificationToken`, `workspace/workspace_member`, `board`, `list`, `card`, `label/card_label`, `checklist/checklist_item`, `comment`, `activity_log`
- `position: doublePrecision` untuk reorder fleksibel (avg prev/next, tanpa reindex massal)
- `visibility` private/public, `member_role` admin/member, index di FK
- `src/lib/auth.ts` (DrizzleAdapter + JWT), `src/app/api/auth/[...nextauth]`, `src/app/api/register`, `middleware.ts`, `/login` & `/register`

### Tahap 2 — Dashboard & Layout
- `src/app/(dashboard)/layout.tsx` + `src/components/layout/sidebar.tsx` (collapsible, Workspaces → Boards) + `src/components/layout/topbar.tsx` (search global, notifikasi, profil)
- `src/app/(dashboard)/boards/page.tsx` — grid board per workspace, background Unsplash/thumb, create workspace & board inline
- `src/lib/actions/workspaces.ts`, `boards.ts` + `src/components/boards/workspace-create.tsx`, `board-create.tsx` (picker warna solid + Unsplash)

### Tahap 3 — Board View + Drag & Drop
- `src/app/(dashboard)/b/[boardId]/page.tsx` — fetch board + lists + cards + labels + checklists + comments + activity (shape untuk client)
- `src/components/board/board-canvas.tsx` — `DragDropContext` + `Droppable type="LIST"` horizontal, background board dinamis, header board (edit title, delete), filter bar, "Add another list"
- `src/components/board/list-column.tsx` — `Draggable` list + `Droppable type="CARD"` per kolom, inline edit title, menu copy/delete list, card badges (due date, checklist progress, comments), "Add a card"
- `src/lib/actions/lists.ts` (create/update/delete/reorder/copy) & `cards.ts` (create/update/delete/copy/moveCard dengan re-spacing `position = (i+1)*1000`)

### Tahap 4 — Card Detail Modal
- `src/components/board/card-modal.tsx` — presisi Trello: cover di atas, edit title/description inline, labels (toggle + create), checklist (progress bar, add/toggle/delete item), dates (date picker + mark complete), cover (10 warna), actions copy/delete, activity/comment feed
- `src/lib/actions/card-extras.ts` — `createLabel`, `toggleCardLabel` (composite delete via `sql`), `createChecklist/addChecklistItem/toggleChecklistItem/deleteChecklistItem/deleteChecklist`, `addComment` (+ activity_log)

### Tahap 5 — Polish & Optimization
- `src/store/board-store.ts` — filter `keyword` + `labels`, `isSidebarCollapsed`
- Filter kartu by keyword/label langsung di `BoardCanvas` (tanpa reload), clear filter, badge count
- Optimistic update untuk add list/card & moveCard, `useTransition` + `router.refresh()`
- Scrollbar Trello, hover outline `#0c66e4`, shadow, backdrop blur, responsive
- `tsc --noEmit` ✅ passed

## Menjalankan

```bash
cd kanban
cp .env.example .env
# isi .env:
# DATABASE_URL="postgresql://postgres:postgres@localhost:5432/trello_clone"
# NEXTAUTH_URL="http://localhost:3000"
# NEXTAUTH_SECRET="random-32-char-min"
# GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET (opsional)
# NEXT_PUBLIC_UNSPLASH_ACCESS_KEY (opsional, fallback ke 6 gambar default)

npm install
# Postgres via Docker:
docker run --name trello-pg -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=trello_clone -p 5432:5432 -d postgres:16

npm run db:push   # push schema Drizzle (atau db:generate + db:migrate)
npm run dev       # http://localhost:3000
```

Flow: `/` → `/register` → `/login` (atau Google) → `/boards` (buat Workspace → buat Board) → `/b/[boardId]` (drag list/card, klik kartu untuk modal lengkap).

## Deploy
- Vercel + Neon/Supabase/Railway Postgres — set `DATABASE_URL`, `NEXTAUTH_SECRET`, `NEXTAUTH_URL=https://domain.vercel.app`
- `npm run build` lalu deploy

## Catatan
- `drizzle.config.ts` → `dialect: postgresql`, `schema: ./src/db/schema.ts`
- `next.config.mjs` → `images.remotePatterns` untuk Unsplash & avatar
- Tidak memakai Prisma sama sekali
