import {
  REST,
  Routes,
  RESTPostAPIChatInputApplicationCommandsJSONBody,
} from "discord.js";
import config from "../config.js";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const commands: RESTPostAPIChatInputApplicationCommandsJSONBody[] = [];

// ../commands relative to misc_actions/
const foldersPath = path.join(__dirname, "../commands");
const commandFolders = fs.readdirSync(foldersPath);

(async () => {
  for (const folder of commandFolders) {
    if (folder === "test") continue;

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
      const commandModule = await import(`file://${filePath}`);
      const command = commandModule.default || commandModule;

      if ("data" in command && "execute" in command) {
        command.data.setDMPermission(false);
        commands.push(command.data.toJSON());
      } else {
        console.log(
          `[WARNING] The command at ${filePath} is missing a required "data" or "execute" property.`,
        );
      }
    }
  }

  const rest = new REST().setToken(config.secrets.token);

  try {
    console.log("Started refreshing application commands.");

    const data = (await rest.put(
      Routes.applicationGuildCommands(config.secrets.clientId, config.guildId),
      { body: commands },
    )) as unknown[];

    console.log(`Successfully reloaded ${data.length} commands.`);
    process.exit(0);
  } catch (error) {
    console.error(error);
    process.exit(1);
  }
})();
