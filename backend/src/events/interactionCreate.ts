import { Events, Interaction } from "discord.js";
import config from "../config.js";
import { GENERIC_ISSUE } from "../templates/errors.js";
import { recordCommandUse } from "../services/activityStats.js";
import { logger } from "../utils/logger.js";
import spooncraftSettings from "../utils/spooncraftSettings.js";
import {
  handleRoleSelection,
  PREMIUM_ROLE_SELECTION_CUSTOM_ID,
  ROLE_SELECTION_CUSTOM_ID,
} from "../services/roleSelection.js";

export default {
  name: Events.InteractionCreate,
  async execute(interaction: Interaction) {
    if (
      interaction.isChatInputCommand() ||
      interaction.isContextMenuCommand()
    ) {
      const command = interaction.client.commands.get(interaction.commandName);

      if (!command) return;

      if (interaction.guildId === config.guildId) {
        recordCommandUse(interaction.commandName);
      }

      logger.debug(`Command execution: /${interaction.commandName}`, {
        user: `${interaction.user.username} (${interaction.user.id})`,
        guild: `${interaction.guild?.name ?? "DM"}${interaction.guildId ? ` (${interaction.guildId})` : ""}`,
        channel: interaction.channel?.id ?? "DM",
      });

      try {
        await command.execute(interaction);
      } catch (error) {
        logger.error(`Command failed: /${interaction.commandName}`, {
          error,
          user: `${interaction.user.username} (${interaction.user.id})`,
          guild: `${interaction.guild?.name ?? "DM"}${interaction.guildId ? ` (${interaction.guildId})` : ""}`,
          channel: interaction.channel?.id ?? "DM",
        });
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

    if (interaction.isStringSelectMenu()) {
      if (
        interaction.customId === ROLE_SELECTION_CUSTOM_ID ||
        interaction.customId === PREMIUM_ROLE_SELECTION_CUSTOM_ID
      ) {
        await handleRoleSelection(interaction);
      }
    }
  },
};
