import { Events, Interaction } from "discord.js";
import { GENERIC_ISSUE } from "../templates/errors.js";
import spooncraftSettings from "../utils/spooncraftSettings.js";

export default {
  name: Events.InteractionCreate,
  async execute(interaction: Interaction) {
    if (interaction.isChatInputCommand() || interaction.isContextMenuCommand()) {
      const command = interaction.client.commands.get(interaction.commandName);

      if (!command) return;

      try {
        await command.execute(interaction);
      } catch (error) {
        console.error(error);
        const payload = GENERIC_ISSUE();
        if (interaction.deferred || interaction.replied) {
          await interaction.followUp(payload);
        } else {
          await interaction.reply(payload);
        }
      }
    }

    if (interaction.isButton()) {
      if (interaction.customId === "SpooncraftSettings") {
        await spooncraftSettings(interaction);
      }
    }
  },
};
