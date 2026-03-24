import { ChatInputCommandInteraction, MessageFlags } from "discord.js";
import db from "../../../models/index.js";
import { CUSTOM_ISSUE } from "../../../templates/errors.js";
import { cancelReminder } from "../../../services/reminderScheduler.js";
import { logger } from "../../../utils/logger.js";

export default {
  async execute(interaction: ChatInputCommandInteraction) {
    const reminderId = interaction.options.getInteger("id", true);

    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    try {
      const reminder = await db.Reminder.findByPk(reminderId);

      if (!reminder) {
        logger.warn(
          `/${interaction.commandName} - No reminder found with ID ${reminderId}`,
          {
            user: `${interaction.user.username} (${interaction.user.id})`,
            guild: `${interaction.guild?.name ?? "DM"}${interaction.guildId ? ` (${interaction.guildId})` : ""}`,
          },
        );
        return await interaction.followUp(
          CUSTOM_ISSUE("Failed to find a reminder with that ID."),
        );
      }

      if (reminder.memberId !== interaction.user.id) {
        logger.warn(
          `/${interaction.commandName} - User ${interaction.user.username} tried to delete reminder ${reminderId} owned by ${reminder.memberId}`,
          {
            user: `${interaction.user.username} (${interaction.user.id})`,
            guild: `${interaction.guild?.name ?? "DM"}${interaction.guildId ? ` (${interaction.guildId})` : ""}`,
          },
        );
        return await interaction.followUp(
          CUSTOM_ISSUE("You can only delete your own reminders."),
        );
      }

      await reminder.destroy();
      cancelReminder(reminderId);

      await interaction.followUp({
        content: `Successfully deleted reminder **#${reminderId}**.`,
        flags: MessageFlags.Ephemeral,
      });
    } catch (error) {
      logger.error("Error in remind delete command:", error);
      await interaction.followUp(
        CUSTOM_ISSUE("An error occurred while deleting the reminder."),
      );
    }
  },
};
