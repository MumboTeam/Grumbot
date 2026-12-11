# Grumbot Minecraft

Server-side Grumbot for Fabric (multi-version via [Stonecutter](https://stonecutter.kikugie.dev/)) and Paper. It handles whitelisting through the Grumbot API, moderation commands, infractions pushed over Redis, and mute enforcement.

## Project Structure
`common/` - All logic, with no platform imports. Uses the server only through `platform.*`\
`fabric/` - Fabric adapter, one jar per Minecraft version (`fabric/versions/<mc>/`)\
`paper/` - Paper adapter, one jar built against the oldest supported API

If you need something new from the server, add it to `Platform`/`GrumbotPlayer` and implement it in `FabricPlatform` and `PaperPlatform`.

## Config

`config/grumbot.json` (Fabric) or `plugins/Grumbot/grumbot.json` (Paper). Optional `mutedCommands` lists the commands muted players can't use (Paper only; Fabric blocks all signed message commands).

Permissions: `grumbot.commands.<command>`, `grumbot.feedback`, `minecraft.bypass.whitelist` (checked through LuckPerms if installed).

## Build

```bash
./gradlew build                    # needs Java 25
./gradlew :fabric:26.3:runServer   # or :paper:runServer
```

Jars: `fabric/versions/<mc>/build/libs/` and `paper/build/libs/` (ignore `-dev`).

## Adding a Fabric version

1. Add it to `versions(...)` in `settings.gradle.kts`.
2. Add a `["<mc>"]` table to `fabric/stonecutter.properties.toml`.
3. Handle API differences with Stonecutter comments (`//? if >=26.1 {`) or replacements in `fabric/stonecutter.gradle.kts`.
4. Switch versions with `./gradlew ":fabric:Set active project to <mc>"`, then run `":fabric:Reset active project"` before committing.
