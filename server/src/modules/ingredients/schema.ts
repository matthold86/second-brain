export const ingredientsMigrationSql = `
  CREATE TABLE IF NOT EXISTS ingredients (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE UNIQUE INDEX IF NOT EXISTS ingredients_name_nocase
    ON ingredients (name COLLATE NOCASE);

  WITH names AS (
    SELECT trim(name) AS name, lower(trim(name)) AS key
    FROM meal_ingredients
    WHERE trim(name) != ''
    UNION ALL
    SELECT trim(name) AS name, lower(trim(name)) AS key
    FROM grocery_items
    WHERE trim(name) != ''
  ),
  ranked AS (
    SELECT
      key,
      name,
      ROW_NUMBER() OVER (
        PARTITION BY key
        ORDER BY COUNT(*) DESC, name ASC
      ) AS rn
    FROM names
    GROUP BY key, name
  )
  INSERT INTO ingredients (id, name, created_at)
  SELECT lower(hex(randomblob(16))), name, datetime('now')
  FROM ranked
  WHERE rn = 1;

  ALTER TABLE meal_ingredients ADD COLUMN ingredient_id TEXT REFERENCES ingredients(id);
  ALTER TABLE grocery_items ADD COLUMN ingredient_id TEXT REFERENCES ingredients(id);

  UPDATE meal_ingredients
  SET ingredient_id = (
    SELECT id FROM ingredients
    WHERE lower(ingredients.name) = lower(trim(meal_ingredients.name))
  );

  UPDATE meal_ingredients
  SET name = (
    SELECT name FROM ingredients WHERE id = meal_ingredients.ingredient_id
  )
  WHERE ingredient_id IS NOT NULL;

  UPDATE grocery_items
  SET ingredient_id = (
    SELECT id FROM ingredients
    WHERE lower(ingredients.name) = lower(trim(grocery_items.name))
  );

  UPDATE grocery_items
  SET name = (
    SELECT name FROM ingredients WHERE id = grocery_items.ingredient_id
  )
  WHERE ingredient_id IS NOT NULL;
`;
