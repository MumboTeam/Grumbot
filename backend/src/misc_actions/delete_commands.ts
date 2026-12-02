import { REST, Routes } from "discord.js";
import config from "../config.js";

const rest = new REST().setToken(config.secrets.token);

rest
  .put(
    Routes.applicationGuildCommands(config.secrets.clientId, config.guildId),
    { body: [] },
  )
  .then(() => console.log("Successfully deleted all main guild commands."))
  .catch(console.error);

rest
  .put(
    Routes.applicationGuildCommands(
      config.secrets.clientId,
      config.staffGuildId,
    ),
    { body: [] },
  )
  .then(() => console.log("Successfully deleted all staff guild commands."))
  .catch(console.error);

rest
  .put(Routes.applicationCommands(config.secrets.clientId), { body: [] })
  .then(() => console.log("Successfully deleted all global commands."))
  .catch(console.error);
