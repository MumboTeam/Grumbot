import {
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  StringSelectMenuBuilder,
  StringSelectMenuOptionBuilder,
  LabelBuilder,
  ChatInputCommandInteraction,
  ModalSubmitInteraction,
  MentionableSelectMenuBuilder,
  ChannelSelectMenuBuilder,
  MessageFlags,
  DiscordAPIError,
  APISelectMenuDefaultValue,
  SelectMenuDefaultValueType,
} from "discord.js";
import db from "../../../models/index.js";
import { CUSTOM_ISSUE } from "../../../templates/errors.js";
import { logger } from "../../../utils/logger.js";
import {
  cancelReminder,
  scheduleReminder,
} from "../../../services/reminderScheduler.js";

export default {
  async execute(interaction: ChatInputCommandInteraction) {
    const id = interaction.options.getInteger("id", true);

    const reminder = await db.Reminder.findByPk(id);

    if (!reminder) {
      logger.warn(
        `Command soft-fail: /${interaction.commandName} - Reminder not found.`,
        { userId: interaction.user.id, guildId: interaction.guildId },
      );
      return interaction.reply(CUSTOM_ISSUE("Reminder not found."));
    }

    if (reminder.memberId !== interaction.user.id) {
      logger.warn(
        `Command soft-fail: /${interaction.commandName} - You can only edit your own reminders.`,
        { userId: interaction.user.id, guildId: interaction.guildId },
      );
      return interaction.reply(
        CUSTOM_ISSUE("You can only edit your own reminders."),
      );
    }

    const modal = new ModalBuilder()
      .setCustomId(`remindEditModal_${id}`)
      .setTitle("Edit Reminder");

    const messageInput = new TextInputBuilder()
      .setCustomId("messageInput")
      .setStyle(TextInputStyle.Paragraph)
      .setMaxLength(1200)
      .setRequired(true)
      .setValue(reminder.message);

    const timestamp = Math.floor(new Date(reminder.timestamp).getTime() / 1000);
    const timeInput = new TextInputBuilder()
      .setCustomId("timeInput")
      .setStyle(TextInputStyle.Short)
      .setRequired(true)
      .setValue(timestamp.toString());

    const repeatSelect = new StringSelectMenuBuilder()
      .setCustomId("repeatSelect")
      .setPlaceholder("Select repeat frequency")
      .addOptions(
        new StringSelectMenuOptionBuilder()
          .setLabel("None")
          .setValue("none")
          .setDefault(reminder.repeat_type === "none"),
        new StringSelectMenuOptionBuilder()
          .setLabel("Daily")
          .setValue("daily")
          .setDefault(reminder.repeat_type === "daily"),
        new StringSelectMenuOptionBuilder()
          .setLabel("Weekly")
          .setValue("weekly")
          .setDefault(reminder.repeat_type === "weekly"),
        new StringSelectMenuOptionBuilder()
          .setLabel("Monthly")
          .setValue("monthly")
          .setDefault(reminder.repeat_type === "monthly"),
      );

    const targetSelect = new MentionableSelectMenuBuilder()
      .setCustomId("targetSelect")
      .setPlaceholder("Select who to ping")
      .setMaxValues(25)
      .setRequired(false);

    if (reminder.targetUsers || reminder.targetRoles) {
      const defaultValues: Array<
        | APISelectMenuDefaultValue<SelectMenuDefaultValueType.Role>
        | APISelectMenuDefaultValue<SelectMenuDefaultValueType.User>
      > = [];
      if (reminder.targetUsers) {
        defaultValues.push(
          ...reminder.targetUsers.split(",").map(
            (
              id: string,
            ): APISelectMenuDefaultValue<SelectMenuDefaultValueType.User> => ({
              id,
              type: SelectMenuDefaultValueType.User,
            }),
          ),
        );
      }
      if (reminder.targetRoles) {
        defaultValues.push(
          ...reminder.targetRoles.split(",").map(
            (
              id: string,
            ): APISelectMenuDefaultValue<SelectMenuDefaultValueType.Role> => ({
              id,
              type: SelectMenuDefaultValueType.Role,
            }),
          ),
        );
      }
      targetSelect.addDefaultValues(...defaultValues);
    }

    const channelSelect = new ChannelSelectMenuBuilder()
      .setCustomId("channelSelect")
      .setPlaceholder("Select channel to send reminder in")
      .setRequired(false);

    if (reminder.channelId) {
      channelSelect.setDefaultChannels(reminder.channelId);
    }

    const messageLabel = new LabelBuilder()
      .setLabel("What?")
      .setTextInputComponent(messageInput);

    const timeLabel = new LabelBuilder()
      .setLabel("When? (Unix Timestamp)")
      .setTextInputComponent(timeInput);

    const repeatLabel = new LabelBuilder()
      .setLabel("Repeat?")
      .setStringSelectMenuComponent(repeatSelect);

    const targetLabel = new LabelBuilder()
      .setLabel("Who?")
      .setMentionableSelectMenuComponent(targetSelect);

    const channelLabel = new LabelBuilder()
      .setLabel("Where?")
      .setChannelSelectMenuComponent(channelSelect);

    modal.addLabelComponents(
      messageLabel,
      timeLabel,
      repeatLabel,
      targetLabel,
      channelLabel,
    );

    await interaction.showModal(modal);

    const filter = (i: ModalSubmitInteraction) =>
      i.customId === `remindEditModal_${id}` &&
      i.user.id === interaction.user.id;

    try {
      const submitted = await interaction.awaitModalSubmit({
        time: 5 * 60 * 1000,
        filter,
      });

      const newMessage = submitted.fields.getTextInputValue("messageInput");
      const newTimestampStr = submitted.fields.getTextInputValue("timeInput");

      let repeatType: "none" | "daily" | "weekly" | "monthly" = "none";
      const repeatTypeArray =
        submitted.fields.getStringSelectValues("repeatSelect");
      if (repeatTypeArray.length > 0) {
        repeatType = repeatTypeArray[0] as typeof repeatType;
      }

      let targetUsers: string | null = null;
      let targetRoles: string | null = null;
      if (submitted.fields.fields.has("targetSelect")) {
        const mentionables =
          submitted.fields.getSelectedMentionables("targetSelect");
        if (mentionables) {
          targetUsers = [...mentionables.users.keys()].join(",") || null;
          targetRoles = [...mentionables.roles.keys()].join(",") || null;
        }
      }

      let channel: string | null = null;
      if (submitted.fields.fields.has("channelSelect")) {
        const channels = submitted.fields.getSelectedChannels("channelSelect");
        if (channels && channels.size > 0) {
          channel = channels.first()?.id || null;
        }
      }

      const newTimestamp = parseInt(newTimestampStr);
      if (isNaN(newTimestamp)) {
        logger.warn(
          `/${interaction.commandName} - Invalid timestamp format ("${newTimestampStr}")`,
          {
            user: `${interaction.user.username} (${interaction.user.id})`,
            guild: `${interaction.guild?.name ?? "DM"}${interaction.guildId ? ` (${interaction.guildId})` : ""}`,
          },
        );
        await submitted.reply(CUSTOM_ISSUE("Invalid timestamp format"));
        return;
      }

      const date = new Date(newTimestamp * 1000);
      if (date.getTime() < Date.now()) {
        logger.warn(
          `/${interaction.commandName} - Time must be in the future ("${newTimestampStr}")`,
          {
            user: `${interaction.user.username} (${interaction.user.id})`,
            guild: `${interaction.guild?.name ?? "DM"}${interaction.guildId ? ` (${interaction.guildId})` : ""}`,
          },
        );
        await submitted.reply(CUSTOM_ISSUE("Time must be in the future"));
        return;
      }

      // Validate Channel
      if (channel) {
        const channelObj = await interaction.guild?.channels.fetch(channel);
        if (!channelObj || !channelObj.isTextBased()) {
          logger.warn(
            `/${interaction.commandName} - Channel ${channel} is not a text channel`,
            {
              user: `${interaction.user.username} (${interaction.user.id})`,
              guild: `${interaction.guild?.name ?? "DM"}${interaction.guildId ? ` (${interaction.guildId})` : ""}`,
            },
          );
          await submitted.reply(CUSTOM_ISSUE("Please choose a text channel."));
          return;
        }
      }

      reminder.message = newMessage;
      reminder.timestamp = date;
      reminder.repeat_type = repeatType;
      reminder.targetUsers = targetUsers;
      reminder.targetRoles = targetRoles;
      reminder.channelId = channel;
      await reminder.save();

      // Update the scheduler
      cancelReminder(reminder.id);
      scheduleReminder(reminder);

      await submitted.reply({
        content: `Reminder edited successfully. Next trigger: <t:${newTimestamp}:F>`,
        flags: MessageFlags.Ephemeral,
      });
    } catch (err) {
      if ((err as DiscordAPIError).code === "InteractionCollectorError") {
        // Timeout
      } else {
        logger.error(err);
      }
    }
  },
};
