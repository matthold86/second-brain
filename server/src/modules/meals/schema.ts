export const mealsMigrationSql = `
  CREATE TABLE IF NOT EXISTS meals (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    default_slot TEXT NOT NULL DEFAULT 'any',
    notes TEXT,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS meal_ingredients (
    id TEXT PRIMARY KEY,
    meal_id TEXT NOT NULL,
    name TEXT NOT NULL,
    quantity TEXT,
    unit TEXT,
    sort_order INTEGER NOT NULL DEFAULT 0,
    FOREIGN KEY (meal_id) REFERENCES meals(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS meal_plans (
    date TEXT NOT NULL,
    slot TEXT NOT NULL,
    meal_id TEXT NOT NULL,
    adherence TEXT,
    deviation_note TEXT,
    PRIMARY KEY (date, slot),
    FOREIGN KEY (meal_id) REFERENCES meals(id)
  );
`;

export const mealServingsMigrationSql = `
  ALTER TABLE meals ADD COLUMN servings INTEGER;
`;

export const mealSlotsMigrationSql = `
  ALTER TABLE meals ADD COLUMN slots TEXT NOT NULL DEFAULT '["breakfast","lunch","dinner"]';

  UPDATE meals SET slots = CASE default_slot
    WHEN 'breakfast' THEN '["breakfast"]'
    WHEN 'lunch' THEN '["lunch"]'
    WHEN 'dinner' THEN '["dinner"]'
    ELSE '["breakfast","lunch","dinner"]'
  END;

  ALTER TABLE meals DROP COLUMN default_slot;
`;

export const mealPlansMultiMigrationSql = `
  CREATE TABLE meal_plans_multi (
    id TEXT PRIMARY KEY,
    date TEXT NOT NULL,
    slot TEXT NOT NULL,
    meal_id TEXT NOT NULL,
    adherence TEXT,
    deviation_note TEXT,
    sort_order INTEGER NOT NULL DEFAULT 0,
    FOREIGN KEY (meal_id) REFERENCES meals(id)
  );

  INSERT INTO meal_plans_multi (id, date, slot, meal_id, adherence, deviation_note, sort_order)
  SELECT lower(hex(randomblob(16))), date, slot, meal_id, adherence, deviation_note, 1
  FROM meal_plans;

  DROP TABLE meal_plans;
  ALTER TABLE meal_plans_multi RENAME TO meal_plans;

  CREATE UNIQUE INDEX IF NOT EXISTS meal_plans_date_slot_meal
    ON meal_plans (date, slot, meal_id);
`;
