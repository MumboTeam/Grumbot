import {
  ChatInputCommandInteraction,
  EmbedBuilder,
  ButtonBuilder,
  ActionRowBuilder,
  ButtonStyle,
  ButtonInteraction,
  MessageFlags,
  GuildMemberRoleManager,
} from "discord.js";
import { Op } from "sequelize";
import db from "../../../models/index.js";
import type { ReminderInstance } from "../../../models/reminder.js";
import config from "../../../config.js";
import { CUSTOM_ISSUE } from "../../../templates/errors.js";
import { logger } from "../../../utils/logger.js";

const PAGE_SIZE = 5;

function formatReminderRow(reminder: ReminderInstance) {
  const timestamp = Math.floor(new Date(reminder.timestamp).getTime() / 1000);
  let repeatText = null;
  if (reminder.repeat_type !== "none") {
    repeatText =
      reminder.repeat_type.charAt(0).toUpperCase() +
      reminder.repeat_type.slice(1);
  }

  let locationText = "DM";
  if (reminder.channelId) {
    locationText = `<#${reminder.channelId}>`;
  }

  let messageText = reminder.message;
  if (messageText.length > 300) {
    messageText = messageText.substring(0, 300) + "...";
  }

  return {
    name: `**ID: ${reminder.id}** — <t:${timestamp}:F>`,
    value: `**${locationText}**${repeatText ? ` - ${repeatText}` : ""}\n${messageText}`,
  };
}

async function fetchRemindersAndBuildEmbed(
  interaction: ChatInputCommandInteraction,
  page: number = 1,
) {
  const offset = (page - 1) * PAGE_SIZE;

  const userId = interaction.user.id;
  const memberRoles =
    (interaction.member?.roles as GuildMemberRoleManager)?.cache.map(
      (r) => r.id,
    ) || [];

  const roleConditions = memberRoles.map((roleId) => ({
    targetRoles: {
      [Op.like]: `%${roleId}%`,
    },
  }));

  const { count, rows } = await db.Reminder.findAndCountAll({
    where: {
      [Op.or]: [
        { memberId: userId },
        { targetUsers: { [Op.like]: `%${userId}%` } },
        ...roleConditions,
      ],
    },
    order: [["timestamp", "ASC"]],
    limit: PAGE_SIZE,
    offset,
  });

  if (count === 0) {
    return {
      embed: new EmbedBuilder()
        .setColor(parseInt(config.colors.primary))
        .setTitle("Reminders")
        .setDescription("There are no active reminders."),
      totalPages: 0,
      currentPage: 1,
      hasData: false,
    };
  }

  const totalPages = Math.max(1, Math.ceil(count / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);

  const fields = rows.map((r) => formatReminderRow(r));

  const embed = new EmbedBuilder()
    .setColor(parseInt(config.colors.primary))
    .setTitle(`Reminders (Page ${currentPage} of ${totalPages})`)
    .addFields(fields);

  return {
    embed,
    totalPages,
    currentPage,
    hasData: true,
  };
}

export default {
  async execute(interaction: ChatInputCommandInteraction) {
    const page = 1;
    const ephemeral = interaction.options.getBoolean("hidden") ?? true;

    await interaction.deferReply({
      flags: ephemeral ? MessageFlags.Ephemeral : undefined,
    });

    try {
      const { embed, totalPages, currentPage, hasData } =
        await fetchRemindersAndBuildEmbed(interaction, page);

      if (!hasData) {
        return await interaction.followUp({
          embeds: [embed],
          flags: ephemeral ? MessageFlags.Ephemeral : undefined,
        });
      }

      const nextPage = new ButtonBuilder()
        .setCustomId("nextPageReminders")
        .setEmoji("1475198943095685290")
        .setStyle(ButtonStyle.Primary)
        .setDisabled(totalPages <= 1);

      const previousPage = new ButtonBuilder()
        .setCustomId("previousPageReminders")
        .setEmoji("1475198911240208526")
        .setStyle(ButtonStyle.Primary)
        .setDisabled(true);

      const actionRow = new ActionRowBuilder<ButtonBuilder>().addComponents(
        previousPage,
        nextPage,
      );

      const response = await interaction.followUp({
        embeds: [embed],
        components: [actionRow],
        flags: ephemeral ? MessageFlags.Ephemeral : undefined,
        withResponse: true,
      });

      let currentPageState = currentPage;

      const collector = response.createMessageComponentCollector({
        time: 2 * 60 * 1000,
      });

      collector.on("collect", async (button: ButtonInteraction) => {
        try {
          if (button.customId == "previousPageReminders") {
            currentPageState = Math.max(1, currentPageState - 1);
          } else if (button.customId == "nextPageReminders") {
            currentPageState = Math.min(totalPages, currentPageState + 1);
          }

          const { embed: newEmbed } = await fetchRemindersAndBuildEmbed(
            interaction,
            currentPageState,
          );

          previousPage.setDisabled(currentPageState === 1);
          nextPage.setDisabled(currentPageState === totalPages);

          await button.update({
            embeds: [newEmbed],
            components: [actionRow],
          });
        } catch {
          /* ignore */
        }
      });
    } catch (error) {
      logger.error("Error in remind list command:", error);
      await interaction.followUp(
        CUSTOM_ISSUE("An error occurred while fetching reminders."),
      );
    }
  },
};
