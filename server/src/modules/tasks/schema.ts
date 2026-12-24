export const tasksMigrationSql = `
  CREATE TABLE IF NOT EXISTS tasks (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    due_date TEXT,
    status TEXT NOT NULL DEFAULT 'open',
    completed_on TEXT,
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
  );
`;

export const taskDetailsMigrationSql = `
  ALTER TABLE tasks ADD COLUMN description TEXT;
  ALTER TABLE tasks ADD COLUMN location TEXT;
`;
