# Kanban — Papan kerja yang keliatan

Papan, daftar, kartu. Drag & drop presisi, label, checklist ber-progress, tanggal, cover, komentar — tanpa Docker, tanpa Neon.

## Stack
- **Next.js 15 App Router + React 18 + TypeScript + Tailwind**
- **Drizzle ORM + PGlite** — Postgres sebagai file lokal `data/kanban.db` (driver `pglite`, bukan `pg` host)
- **@hello-pangea/dnd** — drag List horizontal + Card antar kolom
- **Zustand + TanStack Query**
- **NextAuth v4 + @auth/drizzle-adapter** — Credentials (bcryptjs) + Google OAuth
- **Shadcn UI + Lucide**

## Identitas
Rombakan dari Trello clone → **Kanban**. Palette `ink #0A0A0A` / `paper #FCFCF9` / `mustard #E8B44A` / `clay #D96B4C` / `forest #1A3A2F`. Font `Instrument Serif` + `Instrument Sans` + `IBM Plex Mono`. Landing workshop anti-AI-slop dengan preview papan 3 kolom + tape.

## Menjalankan (Windows, tanpa Docker — sudah disiapkan)

```bat
cd kanban
copy .env.example .env   :: sudah ada data/kanban.db
npm install              :: kalau belum
npm run db:seed          :: isi akun & papan demo (opsional, sudah terseed)
npm run dev              :: http://localhost:3000
```

Buka `/` (landing) → `Daftar` / `Masuk` → `/boards` → `/b/[boardId]`.

## Akun sample (password semua: `demo1234`)

| Email | Password | Peran |
|-------|----------|-------|
| `demo@kanban.local` | `demo1234` | Owner workspace `Studio Kanban` |
| `galih@kanban.local` | `demo1234` | Member |
| `admin@kanban.local` | `demo1234` | Member |

Workspace demo: **Studio Kanban** — 1 board **Rilis v2.4 — Kanban**, 3 list (Daftar / Dikerjain / Selesai), 7 kartu, 4 label, 2 checklist, 3 komentar.

> Login juga bisa via **Register** — akun baru otomatis bisa buat workspace sendiri.

## Database — file lokal

- **Dev lokal:** `data/kanban.db` (folder, bukan 1 file — PGlite data directory). Sudah ada, di-ignore git via `.gitignore` → `data`.
- **Config:** `drizzle.config.ts` → `driver: "pglite"`, `url: "./data/kanban.db"` dan `src/db/index.ts` → `new PGlite("./data/kanban.db")`.
- **Perintah Drizzle:**
  ```bat
  npm run db:push   --force   :: push schema ke kanban.db
  npm run db:seed              :: seed akun & board demo
  npm run db:generate / db:migrate (alternatif)
  ```

## Saat deploy (Vercel / produksi)

PGlite file lokal hanya untuk dev. Untuk produksi, ganti ke Postgres hosted:

1. Buat DB di Neon / Supabase / Railway → copy `DATABASE_URL` (dengan `?sslmode=require` bila perlu).
2. Ganti `src/db/index.ts` ke `drizzle-orm/node-postgres` + `pg Pool` (versi lama ada di git history) dan `drizzle.config.ts` ke `dialect: postgresql` tanpa `driver: pglite`.
3. Set env di Vercel: `DATABASE_URL`, `NEXTAUTH_SECRET`, `NEXTAUTH_URL=https://domain.vercel.app`.
4. `npm run db:push` ke DB hosted sekali, lalu deploy.

## Struktur

```
src/
  app/page.tsx                    Landing Kanban (no slop)
  app/(auth)/login, register      Auth — style Kanban
  app/(dashboard)/boards/page.tsx  Grid papan per workspace
  app/(dashboard)/b/[boardId]/page.tsx  Board view (fetch + shape)
  components/layout/topbar.tsx, sidebar.tsx
  components/board/board-canvas.tsx, list-column.tsx, card-modal.tsx
  components/boards/workspace-create.tsx, board-create.tsx
  db/schema.ts                    14 tabel (user, workspace, board, list, card, label, checklist, comment, activity_log)
  db/index.ts                     PGlite kanban.db
  lib/actions/{workspaces,boards,lists,cards,card-extras}.ts
  store/board-store.ts             filter keyword + label
scripts/seed.ts                   seed akun & papan demo
data/kanban.db/                   DB lokal (di-ignore)
```

## Reset demo

```bat
npm run db:seed
```

Seed menghapus data demo lama lalu membuat ulang 3 user + workspace + board lengkap — aman dijalankan ulang.
