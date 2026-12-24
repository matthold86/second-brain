import { serve } from "@hono/node-server";
import { app } from "./app.js";
import { env } from "./kernel/env.js";
import { migrate } from "./kernel/migrate.js";
import { seedDefaultHabits } from "./modules/habits/index.js";

migrate();
seedDefaultHabits();

serve(
  {
    fetch: app.fetch,
    port: env.port,
  },
  (info) => {
    console.log(`Second Brain listening on http://localhost:${info.port}`);
  },
);
