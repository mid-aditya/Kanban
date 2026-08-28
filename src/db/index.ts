import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import * as schema from "./schema";
import fs from "fs";
import path from "path";

const dataDir = path.join(process.cwd(), "data");
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });

const dbPath = path.join(dataDir, "kanban.db");

// Singleton agar hot-reload Next.js tidak bikin banyak instance PGlite
const globalForPGlite = globalThis as unknown as { __pglite?: PGlite; __db?: ReturnType<typeof drizzle> };

function getDb() {
  if (globalForPGlite.__db) return globalForPGlite.__db;
  const client = globalForPGlite.__pglite ?? new PGlite(dbPath);
  globalForPGlite.__pglite = client;
  const db = drizzle(client, { schema });
  globalForPGlite.__db = db;
  return db;
}

export const db = getDb();
export type Db = typeof db;

export const getPGliteClient = () => globalForPGlite.__pglite!;
