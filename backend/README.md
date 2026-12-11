# Grumbot Backend

Discord bot and API on port 8000. It reads `../config/config.toml` and `../config/secrets.toml`, and needs MariaDB/MySQL and Redis.

## Project Structure
`src/commands/` - Slash commands, grouped by category\
`src/events/` - Discord event handlers\
`src/api/` - Express API used by the website and the Minecraft mod\
`src/misc_actions/` - One-off scripts (imports, backfills, command deployment)\
`migrations/` - Sequelize migrations

## Setup

```bash
npm install
npm run dev              # watch mode
npm run build && npm start
npm run deploy-commands  # register slash commands with Discord
npm run db:migrate       # (db:migrate:undo to roll back)
```
