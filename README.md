# <img src=".github/assets/grumbot.png" alt="" height="24"> Grumbot

The multi-purpose bot for the Mumbo Jumbo Discord.

## Project Structure

`backend/` - Discord bot and API (TypeScript, discord.js)\
`web/` - Web frontend: leaderboard, stats, member pages (Next.js)\
`minecraft/` - Server-side plugin/mod for Fabric, Paper and Velocity (Java)

## Setup

```bash
cp config/config.example.toml config/config.toml
cp config/secrets.example.toml config/secrets.toml
npm --prefix backend install && npm --prefix web install
npm run db:migrate
npm run deploy-commands
npm run dev
```

Root scripts (`dev`, `build`, `start`, `lint`, `typecheck`) run both projects. Add `:backend` or `:web` to run just one.
