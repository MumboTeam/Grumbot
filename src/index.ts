import fs from "fs";
import path from "path";
import {
  Client,
  Collection,
  GatewayIntentBits,
  Partials,
} from "discord.js";
import config from "./config.js";
import { fileURLToPath } from "url";
import { Command } from "./types/command.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.DirectMessages,
  ],
  partials: [Partials.Channel],
});

// Setup commands
console.log("Registering Commands...");
client.commands = new Collection();

const foldersPath = path.join(__dirname, "commands");
const commandFolders = fs.readdirSync(foldersPath);

for (const folder of commandFolders) {
  // Check if folder is a directory and not test (if needed)
  if (folder === "test") continue;

  const commandsPath = path.join(foldersPath, folder);
  if (!fs.statSync(commandsPath).isDirectory()) continue;

  const commandFiles = fs
    .readdirSync(commandsPath)
    .filter(
      (file) =>
        file.endsWith(".js") ||
        (file.endsWith(".ts") && !file.endsWith(".d.ts"))
    );

  for (const file of commandFiles) {
    const filePath = path.join(commandsPath, file);
    // Dynamic import
    const commandModule = await import(`file://${filePath}`);
    const command: Command = commandModule.default || commandModule;

    if ("data" in command && "execute" in command) {
      client.commands.set(command.data.name, command);
    } else {
      console.log(
        `[WARNING] The command at ${filePath} is missing a required "data" or "execute" property.`
      );
    }
  }
}

// Setup events
console.log("Registering Events...");
const eventsPath = path.join(__dirname, "events");
const eventFiles = fs
  .readdirSync(eventsPath)
  .filter(
    (file) =>
      file.endsWith(".js") || (file.endsWith(".ts") && !file.endsWith(".d.ts"))
  );

for (const file of eventFiles) {
  const filePath = path.join(eventsPath, file);
  const eventModule = await import(`file://${filePath}`);
  const event = eventModule.default || eventModule;

  if (event.once) {
    client.once(event.name, (...args) => event.execute(...args));
  } else {
    client.on(event.name, (...args) => event.execute(...args));
  }
}

client.login(config.secrets.token);
