import { sqlite } from "./db.js";
import { habitsMigrationSql } from "../modules/habits/schema.js";
import { seedDefaultHabits } from "../modules/habits/store.js";
import { groceryMigrationSql } from "../modules/grocery/schema.js";
import {
  mealPlansMultiMigrationSql,
  mealServingsMigrationSql,
  mealSlotsMigrationSql,
  mealsMigrationSql,
} from "../modules/meals/schema.js";
import { taskDetailsMigrationSql, tasksMigrationSql } from "../modules/tasks/schema.js";

const migrations = [
  {
    id: "0001_kernel",
    sql: `
      CREATE TABLE IF NOT EXISTS schema_migrations (
        id TEXT PRIMARY KEY,
        applied_at TEXT NOT NULL
      );
    `,
  },
  {
    id: "0002_habits",
    sql: habitsMigrationSql,
  },
  {
    id: "0003_tasks",
    sql: tasksMigrationSql,
  },
  {
    id: "0004_task_details",
    sql: taskDetailsMigrationSql,
  },
  {
    id: "0005_meals",
    sql: mealsMigrationSql,
  },
  {
    id: "0006_grocery",
    sql: groceryMigrationSql,
  },
  {
    id: "0007_meal_servings",
    sql: mealServingsMigrationSql,
  },
  {
    id: "0008_meal_plans_multi",
    sql: mealPlansMultiMigrationSql,
  },
  {
    id: "0009_meal_slots",
    sql: mealSlotsMigrationSql,
  },
];

export function migrate() {
  sqlite.exec(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      id TEXT PRIMARY KEY,
      applied_at TEXT NOT NULL
    );
  `);

  const applied = new Set(
    sqlite
      .prepare("SELECT id FROM schema_migrations")
      .all()
      .map((row) => (row as { id: string }).id),
  );

  const insert = sqlite.prepare(
    "INSERT INTO schema_migrations (id, applied_at) VALUES (?, ?)",
  );

  for (const migration of migrations) {
    if (applied.has(migration.id)) {
      continue;
    }

    const run = sqlite.transaction(() => {
      sqlite.exec(migration.sql);
      insert.run(migration.id, new Date().toISOString());
    });
    run();
  }
}

const isDirectRun = process.argv[1]?.includes("migrate");
if (isDirectRun) {
  migrate();
  seedDefaultHabits();
  console.log("Migrations applied.");
}
