import fs from "fs";
import path from "path";
import { Client, Collection, GatewayIntentBits, Partials } from "discord.js";
import config from "./config.js";
import { fileURLToPath } from "url";
import { Command } from "./types/command.js";
import {
  flushActivityStats,
  stopActivityStatsFlush,
} from "./services/activityStats.js";
import { logger } from "./utils/logger.js";

process.on("uncaughtException", (error) => {
  logger.error("Uncaught Exception", error);
});

process.on("unhandledRejection", (reason) => {
  logger.error("Unhandled Rejection", reason);
});

let shuttingDown = false;

async function handleShutdown(signal: NodeJS.Signals) {
  if (shuttingDown) return;
  shuttingDown = true;
  logger.info(`Process received ${signal}, flushing activity stats`);
  stopActivityStatsFlush();

  let timedOut = false;
  const timeout = new Promise<void>((resolve) => {
    const timer = setTimeout(() => {
      timedOut = true;
      resolve();
    }, 5_000);
    timer.unref();
  });

  try {
    await Promise.race([flushActivityStats(), timeout]);
    if (timedOut) {
      logger.warn("Timed out flushing activity stats on shutdown");
    }
  } catch (error) {
    logger.error("Failed to flush activity stats on shutdown", error);
  }
  process.exit(0);
}

process.on("SIGTERM", () => {
  void handleShutdown("SIGTERM");
});

process.on("SIGINT", () => {
  void handleShutdown("SIGINT");
});

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.GuildModeration,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.DirectMessages,
    GatewayIntentBits.GuildVoiceStates,
    GatewayIntentBits.GuildMessageReactions,
  ],
  partials: [Partials.Channel, Partials.Message, Partials.Reaction],
});

// Setup commands
logger.info("Registering Commands...");
client.commands = new Collection();

const foldersPath = path.join(__dirname, "commands");
const commandFolders = fs.readdirSync(foldersPath);

for (const folder of commandFolders) {
  const commandsPath = path.join(foldersPath, folder);
  if (!fs.statSync(commandsPath).isDirectory()) continue;

  const commandFiles = fs
    .readdirSync(commandsPath)
    .filter(
      (file) =>
        file.endsWith(".js") ||
        (file.endsWith(".ts") && !file.endsWith(".d.ts")),
    );

  for (const file of commandFiles) {
    const filePath = path.join(commandsPath, file);
    // Dynamic import
    const commandModule = await import(`file://${filePath}`);
    const command: Command = commandModule.default || commandModule;

    if ("data" in command && "execute" in command) {
      client.commands.set(command.data.name, command);
    } else {
      logger.warn(
        `The command at ${filePath} is missing a required "data" or "execute" property.`,
      );
    }
  }
}

// Setup events
logger.info("Registering Events...");
const eventsPath = path.join(__dirname, "events");
const eventFiles = fs
  .readdirSync(eventsPath)
  .filter(
    (file) =>
      file.endsWith(".js") || (file.endsWith(".ts") && !file.endsWith(".d.ts")),
  );

for (const file of eventFiles) {
  const filePath = path.join(eventsPath, file);
  const eventModule = await import(`file://${filePath}`);
  const event = eventModule.default || eventModule;

  if (event.once) {
    client.once(event.name, (...args) =>
      event.execute(...args).catch(logger.error),
    );
  } else {
    client.on(event.name, (...args) =>
      event.execute(...args).catch(logger.error),
    );
  }
}

client.login(config.secrets.token);
