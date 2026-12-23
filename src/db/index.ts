import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import * as schema from "./schema";
import fs from "fs";
import path from "path";

// PGlite di Windows + Next build rawan Aborted() kalau di-init top-level sync.
// Solusi: lazy singleton, tahan WASM sampai query pertama, fallback memory saat build.
const globalForPGlite = globalThis as unknown as {
  __pglite?: PGlite;
  __db?: ReturnType<typeof drizzle>;
  __pgliteReady?: Promise<void>;
  __pgliteHooksRegistered?: boolean;
};

function ensureDataDir() {
  const dataDir = path.join(process.cwd(), "data");
  try {
    if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
  } catch {}
  return dataDir;
}

function getClient(): PGlite {
  if (globalForPGlite.__pglite) return globalForPGlite.__pglite;

  const dataDir = ensureDataDir();
  // PGlite kelola folder sendiri (pakai folder, bukan file .db agar WASM stabil di Windows)
  const dbPath = path.join(dataDir, "kanban");
  const isBuild = process.env.NEXT_PHASE === "phase-production-build";

  let client: PGlite;
  try {
    // Saat `next build` (prerender) jangan pakai FS persistence, pakai in-memory agar tidak Aborted
    client = isBuild ? new PGlite() : new PGlite(dbPath);
  } catch (e) {
    console.error("[PGlite] init failed at", dbPath, "fallback to memory", e);
    client = new PGlite();
  }

  // PGlite butuh waitReady sebelum query pertama; simpan promise agar tidak race
  if ((client as any).waitReady) {
    globalForPGlite.__pgliteReady = (client as any).waitReady.catch((err: unknown) => {
      console.error("[PGlite] waitReady failed", err);
    });
  }

  if (!isBuild && !globalForPGlite.__pgliteHooksRegistered) {
    globalForPGlite.__pgliteHooksRegistered = true;
    const shutdown = () => {
      const active = globalForPGlite.__pglite;
      if (!active) return;
      globalForPGlite.__pglite = undefined;
      globalForPGlite.__db = undefined;
      Promise.resolve(active.close?.()).catch(() => {});
    };
    process.once("beforeExit", shutdown);
    process.once("SIGINT", () => {
      shutdown();
      process.exit(0);
    });
    process.once("SIGTERM", () => {
      shutdown();
      process.exit(0);
    });
  }

  globalForPGlite.__pglite = client;
  return client;
}

export function getDb() {
  if (globalForPGlite.__db) return globalForPGlite.__db;
  const client = getClient();
  const db = drizzle(client as any, { schema });
  globalForPGlite.__db = db;
  return db;
}

// Lazy Proxy: `import { db } from "@/db"` tidak memicu WASM sampai properti diakses.
// Penting: Proxy harus meneruskan prototype chain agar `is(db, PgDatabase)` di DrizzleAdapter tetap true
// (kalau pakai Proxy({}) polos, instanceof/entity check gagal → "Unsupported database type (object)").
export type Db = ReturnType<typeof getDb>;
export const getPGliteClient = () => getClient();
export const waitForDbReady = () => globalForPGlite.__pgliteReady ?? Promise.resolve();

function createLazyDb(): Db {
  let real: Db | null = null;
  const getReal = (): Db => {
    if (!real) real = getDb();
    return real;
  };

  // Dummy target dengan prototype yang sama dengan instance asli (agar instanceof tetap lolos)
  const dummy: any = {};
  try {
    const proto = Object.getPrototypeOf(getDb());
    Object.setPrototypeOf(dummy, proto);
  } catch {}

  return new Proxy(dummy, {
    get(_target: any, prop: string | symbol, _receiver: any) {
      const r: any = getReal();
      // Izinkan check internal Drizzle: entityKind / dialect / session / instanceof
      // Jika prop tidak ada di real, fallback ke target (proto) agar `is()` bisa baca entityKind
      if (prop in r) {
        const v = r[prop as string];
        return typeof v === "function" ? v.bind(r) : v;
      }
      return _target[prop as string];
    },
    has(_target: any, prop: string | symbol) {
      const r: any = getReal();
      return prop in r || prop in _target;
    },
    getPrototypeOf(_target: any) {
      return Object.getPrototypeOf(getReal());
    },
    ownKeys(_target: any) {
      return Reflect.ownKeys(getReal());
    },
    getOwnPropertyDescriptor(_target: any, prop: string | symbol) {
      const desc = Reflect.getOwnPropertyDescriptor(getReal() as any, prop);
      if (desc) return desc;
      return Reflect.getOwnPropertyDescriptor(_target, prop) as any;
    },
  }) as Db;
}

export const db: Db = createLazyDb();
