import { PGlite } from "@electric-sql/pglite";
import fs from "fs";
import path from "path";

const dbPath = path.join(process.cwd(), "data", "kanban.db");
const sqlPath = path.join(process.cwd(), "drizzle", "0000_sudden_redwing.sql");

async function run() {
  const sql = fs.readFileSync(sqlPath, "utf-8");
  const stmts = sql.split("--> statement-breakpoint").map(s => s.trim()).filter(Boolean);
  const client = new PGlite(dbPath);
  console.log(`Migrating ${stmts.length} statements -> ${dbPath}`);
  for (const stmt of stmts) {
    try {
      await client.exec(stmt);
    } catch (e: any) {
      console.error("FAILED:", stmt.slice(0, 120), "\n", e.message);
      await client.close();
      process.exit(1);
    }
  }
  console.log("✓ Migration done");
  await client.close();
}
run();
