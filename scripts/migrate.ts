import { PGlite } from "@electric-sql/pglite";
import fs from "fs";
import path from "path";

const dbPath = path.join(process.cwd(), "data", "kanban");
const drizzleDir = path.join(process.cwd(), "drizzle");

async function run() {
  const files = fs
    .readdirSync(drizzleDir)
    .filter((f) => f.endsWith(".sql"))
    .sort();

  const client = new PGlite(dbPath);
  for (const file of files) {
    const sqlPath = path.join(drizzleDir, file);
    const sql = fs.readFileSync(sqlPath, "utf-8");
    const stmts = sql
      .split("--> statement-breakpoint")
      .map((s) => s.trim())
      .filter(Boolean);
    console.log(`Applying ${file} (${stmts.length} statements)`);
    for (const stmt of stmts) {
      try {
        await client.exec(stmt);
      } catch (e: any) {
        const msg = String(e?.message ?? "");
        if (msg.includes("already exists") || msg.includes("duplicate_object")) {
          continue;
        }
        console.error("FAILED:", stmt.slice(0, 140), "\n", msg);
        await client.close();
        process.exit(1);
      }
    }
  }
  console.log("Migration complete");
  await client.close();
}

run();
