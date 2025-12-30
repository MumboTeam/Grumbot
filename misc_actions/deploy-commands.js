const { REST, Routes } = require("discord.js");
const config = require("../config");
const fs = require("node:fs");
const path = require("node:path");

const commands = [];

const foldersPath = path.join(__dirname, "commands");
const commandFolders = fs.readdirSync(foldersPath);

for (const folder of commandFolders) {
  const commandsPath = path.join(foldersPath, folder);
  const commandFiles = fs.readdirSync(commandsPath);
  for (const file of commandFiles) {
    const filePath = path.join(commandsPath, file);
    const command = require(filePath);
    commands.push(command.data.toJSON());
  }
}

const rest = new REST().setToken(config.secrets.token);

(async () => {
  try {
    console.log("Started refreshing application commands.");

    const data = await rest.put(
      Routes.applicationGuildCommands(config.secrets.clientId, config.guildId),
      { body: commands }
    );

    console.log(`Successfully reloaded ${data.length} commands.`);
    process.exit(0);
  } catch (error) {
    console.error(error);
    process.exit(1);
  }
})();
