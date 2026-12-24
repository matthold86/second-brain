import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, "../../..");

dotenv.config({ path: path.join(repoRoot, ".env") });

export const env = {
  port: Number(process.env.PORT ?? 3001),
  databasePath: path.resolve(
    repoRoot,
    process.env.DATABASE_PATH ?? "./data/second-brain.db",
  ),
  timeZone: process.env.TZ ?? "America/New_York",
  isProduction: process.env.NODE_ENV === "production",
  webDistPath: path.resolve(repoRoot, "web/dist"),
};
