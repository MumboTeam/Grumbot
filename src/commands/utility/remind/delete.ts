import { ChatInputCommandInteraction, MessageFlags } from "discord.js";
import db from "../../../models/index.js";
import { CUSTOM_ISSUE } from "../../../templates/errors.js";
import { cancelReminder } from "../../../services/reminderScheduler.js";

export default {
  async execute(interaction: ChatInputCommandInteraction) {
    const reminderId = interaction.options.getInteger("id", true);

    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    try {
      const reminder = await db.Reminder.findByPk(reminderId);

      if (!reminder) {
        return await interaction.followUp(
          CUSTOM_ISSUE("Failed to find a reminder with that ID."),
        );
      }

      if (reminder.memberId !== interaction.user.id) {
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
      console.error("Error in remind delete command:", error);
      await interaction.followUp(
        CUSTOM_ISSUE("An error occurred while deleting the reminder."),
      );
    }
  },
};
