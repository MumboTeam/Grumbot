# Grumbot Minecraft

Server-side Grumbot for Fabric (multi-version via [Stonecutter](https://stonecutter.kikugie.dev/)), Paper and Velocity. It handles whitelisting through the Grumbot API, moderation commands, infractions pushed over Redis, and mute enforcement.

## Project Structure
`common/` - All logic, with no platform imports. Uses the server only through `platform.*`\
`fabric/` - Fabric adapter, one jar per Minecraft version (`fabric/versions/<mc>/`)\
`paper/` - Paper adapter, one jar built against the oldest supported API\
`velocity/` - Velocity proxy adapter, one jar for every client version the proxy supports

If you need something new from the server, add it to `Platform`/`GrumbotPlayer` and implement it in `FabricPlatform`, `PaperPlatform` and `VelocityPlatform`.

## Velocity

On a network, put Grumbot on the proxy only, not on the backend servers too: otherwise every login is checked twice and every infraction from Redis is applied twice.

Mutes work by cancelling chat and command events, which Velocity only allows for unsigned messages. Signed chat isn't supported: chat has to reach the proxy unsigned (`enforce-secure-profile=false` plus FreedomChat or similar). If a muted player's message arrives signed, Velocity disconnects them ("A proxy plugin caused an illegal protocol state") instead of just blocking the message.

Velocity has no ops, so install LuckPerms on the proxy to grant the permissions below. Without it, no player can use the commands or see staff broadcasts.

## Config

`config/grumbot.json` (Fabric), `plugins/Grumbot/grumbot.json` (Paper) or `plugins/grumbot/grumbot.json` (Velocity). Optional `mutedCommands` lists the commands muted players can't use (Paper and Velocity only; Fabric blocks all signed message commands).

Permissions: `grumbot.commands.<command>`, `grumbot.feedback`, `minecraft.bypass.whitelist` (checked through LuckPerms if installed).

## Placeholders

Show a player's Discord details on their name, e.g. in chat. The colour is their Discord role colour or gradient, mixed into light grey. The hover text is their Discord name and UUID. Discord details are fetched when the player joins.

**Fabric** (needs Placeholder API):

- `%grumbot:name%`: the player's name with the colour and hover text
- `%grumbot:name_hover%`: the player's name with only the hover text

**Paper** (needs PlaceholderAPI):

- `%grumbot_style%`: MiniMessage tags for the colour and hover text, to put right before the player's name. Add `<reset>` after the name to end them. Players with a LuckPerms prefix only get the hover text.

## Build

```bash
./gradlew build                    # needs Java 25
./gradlew :fabric:26.3:runServer   # or :paper:runServer, :velocity:runVelocity
```

Jars: `fabric/versions/<mc>/build/libs/`, `paper/build/libs/` and `velocity/build/libs/` (ignore `-dev`).

## Adding a Fabric version

1. Add it to `versions(...)` in `settings.gradle.kts`.
2. Add a `["<mc>"]` table to `fabric/stonecutter.properties.toml`.
3. Handle API differences with Stonecutter comments (`//? if >=26.1 {`) or replacements in `fabric/stonecutter.gradle.kts`.
4. Switch versions with `./gradlew ":fabric:Set active project to <mc>"`, then run `":fabric:Reset active project"` before committing.
