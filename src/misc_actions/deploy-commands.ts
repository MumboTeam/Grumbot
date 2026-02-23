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

const globalCommands: RESTPostAPIChatInputApplicationCommandsJSONBody[] = [];
const mainCommands: RESTPostAPIChatInputApplicationCommandsJSONBody[] = [];
const staffCommands: RESTPostAPIChatInputApplicationCommandsJSONBody[] = [];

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

      if (
        "data" in command &&
        "execute" in command &&
        "deployOptions" in command
      ) {
        const options = command.deployOptions;
        const jsonData = command.data.toJSON();

        if (options.global) {
          globalCommands.push(jsonData);
        } else {
          if (options.main) mainCommands.push(jsonData);
          if (options.staff) staffCommands.push(jsonData);
        }
      } else {
        console.log(
          `[WARNING] The command at ${filePath} is missing a required "data" or "execute" or "deployOptions" property.`,
        );
      }
    }
  }

  const rest = new REST().setToken(config.secrets.token);

  try {
    console.log("Started refreshing application commands.");

    if (globalCommands.length > 0) {
      const data = (await rest.put(
        Routes.applicationCommands(config.secrets.clientId),
        { body: globalCommands },
      )) as unknown[];
      console.log(`Successfully reloaded ${data.length} global commands.`);
    }

    if (!config.staffGuildId) {
      console.log(
        "Staff guild ID not found. Assuming dev environment. Deploying all commands to main guild.",
      );
      const existingNames = new Set(mainCommands.map((c) => c.name));
      for (const cmd of staffCommands) {
        if (!existingNames.has(cmd.name)) {
          mainCommands.push(cmd);
        }
      }
      staffCommands.length = 0;
    }

    if (mainCommands.length > 0) {
      const data = (await rest.put(
        Routes.applicationGuildCommands(
          config.secrets.clientId,
          config.guildId,
        ),
        { body: mainCommands },
      )) as unknown[];
      console.log(`Successfully reloaded ${data.length} main guild commands.`);
    }

    if (staffCommands.length > 0 && config.staffGuildId) {
      const data = (await rest.put(
        Routes.applicationGuildCommands(
          config.secrets.clientId,
          config.staffGuildId,
        ),
        { body: staffCommands },
      )) as unknown[];
      console.log(`Successfully reloaded ${data.length} staff guild commands.`);
    }

    process.exit(0);
  } catch (error) {
    console.error(error);
    process.exit(1);
  }
})();
