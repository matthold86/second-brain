import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { env } from "./env.js";
import * as schema from "./schema.js";

fs.mkdirSync(path.dirname(env.databasePath), { recursive: true });

export const sqlite = new Database(env.databasePath);
sqlite.pragma("busy_timeout = 5000");
sqlite.pragma("foreign_keys = ON");
// DELETE is more reliable than WAL on Docker Desktop bind mounts.
sqlite.pragma("journal_mode = DELETE");

export const db = drizzle(sqlite, { schema });

function closeDatabase() {
  if (sqlite.open) {
    sqlite.close();
  }
}

process.on("exit", closeDatabase);
process.on("SIGINT", () => {
  closeDatabase();
  process.exit(0);
});
process.on("SIGTERM", () => {
  closeDatabase();
  process.exit(0);
});
