# Grumbot Web

Next.js site for the leaderboard, server statistics, member pages, management tools and the Spooncraft docs.

## Setup

```bash
npm install
npm run dev   # http://localhost:3000
npm run build && npm start
```

`/api`, `/login`, `/logout`, `/uploads` and `/link` are proxied to the backend at `localhost:8000` (see `next.config.ts`), so the backend has to be running.

Set `API_URL` to use a different backend, e.g. `API_URL=https://grum.bot.nu npm run dev`. Be careful: when signed in, any changes you make there are live.

Spooncraft docs are MDX files in `content/spooncraft/`.
