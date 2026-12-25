# Second Brain

A personal day operating system: habits, meals, tasks, fitness, reading, and an evening survey.

Chunk 4 adds meals and grocery. The Meals page is a recipe library. Today has breakfast, lunch, and dinner slots, and each slot can hold several meals. Open a recipe to add ingredients to the grocery list. The evening survey asks whether each planned meal was followed.

## Requirements

- Node.js 22
- npm
- Docker, for the daily-use setup

## Development

```bash
cp .env.example .env
npm install
npm run db:migrate
npm run dev
```

- UI: [http://localhost:5173](http://localhost:5173)
- API: [http://localhost:3001](http://localhost:3001)

Vite proxies `/api` to the Hono server.

## Daily use with Docker

On this laptop:

```bash
docker compose up --build
```

Then open [http://localhost:3000](http://localhost:3000).

The SQLite file lives in `./data/second-brain.db` and is mounted into the container, so rebuilding the image does not wipe your data.

Keep the laptop awake if you want the phone to reach the app.

## Phone access with Tailscale

Docker runs the app. Tailscale lets the phone reach this laptop.

1. Install Tailscale on the laptop and the phone.
2. Sign both into the same tailnet.
3. Leave Docker running and the laptop awake.
4. On the phone, open `http://<laptop-tailscale-name>:3000`.

On the phone, `localhost` means the phone itself, so it will not find the app.

## Backup

Copy `data/second-brain.db` somewhere safe. That file is the whole dataset.

## Repo layout

- `server/` — Hono API, SQLite, domain modules
- `web/` — React UI
- `data/` — SQLite file, gitignored
