import fs from "fs";
import path from "path";
import { execSync } from "child_process";

const dataDir = path.join(process.cwd(), "data");
const targets = ["kanban", "kanban.db"];

for (const name of targets) {
  const full = path.join(dataDir, name);
  if (fs.existsSync(full)) {
    fs.rmSync(full, { recursive: true, force: true });
    console.log(`Removed ${full}`);
  }
}

execSync("npx tsx scripts/migrate.ts", { stdio: "inherit" });
execSync("npx tsx scripts/seed.ts", { stdio: "inherit" });
