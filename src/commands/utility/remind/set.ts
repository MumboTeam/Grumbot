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
} from "discord.js";
import db from "../../../models/index.js";
import { scheduleReminder } from "../../../services/reminderScheduler.js";
import { CUSTOM_ISSUE } from "../../../templates/errors.js";
import { logger } from "../../../utils/logger.js";

const submitControllers = new Map<string, AbortController>();

export default {
  async execute(interaction: ChatInputCommandInteraction) {
    const modal = new ModalBuilder()
      .setCustomId("remindModal")
      .setTitle("Set Reminder");

    const messageInput = new TextInputBuilder()
      .setCustomId("messageInput")
      .setStyle(TextInputStyle.Paragraph)
      .setMaxLength(1200)
      .setRequired(true);

    const timeInput = new TextInputBuilder()
      .setCustomId("timeInput")
      .setStyle(TextInputStyle.Short)
      .setPlaceholder("e.g. " + Math.floor(Date.now() / 1000 + 3600))
      .setRequired(true);

    const repeatSelect = new StringSelectMenuBuilder()
      .setCustomId("repeatSelect")
      .setPlaceholder("Select repeat frequency")
      .addOptions(
        new StringSelectMenuOptionBuilder()
          .setLabel("None")
          .setValue("none")
          .setDefault(true),
        new StringSelectMenuOptionBuilder().setLabel("Daily").setValue("daily"),
        new StringSelectMenuOptionBuilder()
          .setLabel("Weekly")
          .setValue("weekly"),
        new StringSelectMenuOptionBuilder()
          .setLabel("Monthly")
          .setValue("monthly"),
      );

    const targetSelect = new MentionableSelectMenuBuilder()
      .setCustomId("targetSelect")
      .setPlaceholder("Select who to ping")
      .setMaxValues(25)
      .setRequired(false);

    const channelSelect = new ChannelSelectMenuBuilder()
      .setCustomId("channelSelect")
      .setPlaceholder("Select channel to send reminder in")
      .setDefaultChannels(interaction.channelId)
      .setRequired(false);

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

    const existingController = submitControllers.get(interaction.user.id);
    if (existingController) {
      existingController.abort();
    }
    const controller = new AbortController();
    submitControllers.set(interaction.user.id, controller);

    // Wait for submission
    const filter = (i: ModalSubmitInteraction) =>
      i.customId === "remindModal" && i.user.id === interaction.user.id;

    try {
      const abortPromise = new Promise<never>((_, reject) => {
        controller.signal.addEventListener("abort", () => {
          reject(new Error("AbortError"));
        });
      });

      const submitted = (await Promise.race([
        interaction.awaitModalSubmit({
          time: 5 * 60 * 1000,
          filter,
        }),
        abortPromise,
      ])) as ModalSubmitInteraction;

      const message = submitted.fields.getTextInputValue("messageInput");
      const timestampStr = submitted.fields.getTextInputValue("timeInput");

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

      // Validate timestamp
      const timestamp = parseInt(timestampStr);
      if (isNaN(timestamp)) {
        logger.warn(
          `/${interaction.commandName} - Invalid timestamp format ("${timestampStr}")`,
          {
            user: `${interaction.user.username} (${interaction.user.id})`,
            guild: `${interaction.guild?.name ?? "DM"}${interaction.guildId ? ` (${interaction.guildId})` : ""}`,
          },
        );
        await submitted.reply(CUSTOM_ISSUE("Invalid timestamp format."));
        return;
      }

      const date = new Date(timestamp * 1000);
      if (date.getTime() < Date.now()) {
        logger.warn(
          `/${interaction.commandName} - Time must be in the future ("${timestampStr}")`,
          {
            user: `${interaction.user.username} (${interaction.user.id})`,
            guild: `${interaction.guild?.name ?? "DM"}${interaction.guildId ? ` (${interaction.guildId})` : ""}`,
          },
        );
        await submitted.reply(CUSTOM_ISSUE("Time must be in the future."));
        return;
      }

      // Validate Channel
      if (channel) {
        const channelObj = await interaction.guild?.channels.fetch(channel);
        if (!channelObj || !channelObj.isTextBased()) {
          logger.warn(
            `/${interaction.commandName} - ${channel} is not a text channel`,
            {
              user: `${interaction.user.username} (${interaction.user.id})`,
              guild: `${interaction.guild?.name ?? "DM"}${interaction.guildId ? ` (${interaction.guildId})` : ""}`,
            },
          );
          await submitted.reply(CUSTOM_ISSUE("Please choose a text channel."));
          return;
        }
      }

      // Save to DB
      const reminder = await db.Reminder.create({
        message,
        timestamp: date,
        repeat_type: repeatType,
        memberId: interaction.user.id,
        channelId: channel,
        targetUsers: targetUsers,
        targetRoles: targetRoles,
      });

      scheduleReminder(reminder);

      await submitted.reply({
        content: `Reminder set for <t:${timestamp}:F> with repeat: ${repeatType}`,
        flags: MessageFlags.Ephemeral,
      });
    } catch (err) {
      if ((err as Error).message === "AbortError") {
        // Command was run a second time
      } else if ((err as DiscordAPIError).code === 10016) {
        // Timeout
      } else {
        logger.error(`/${interaction.commandName} - Error:`, { err });
      }
    } finally {
      if (submitControllers.get(interaction.user.id) === controller) {
        submitControllers.delete(interaction.user.id);
      }
    }
  },
};
