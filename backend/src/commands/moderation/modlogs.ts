import {
  SlashCommandBuilder,
  InteractionContextType,
  MessageFlags,
  EmbedBuilder,
  ButtonBuilder,
  ActionRowBuilder,
  ButtonStyle,
  ChatInputCommandInteraction,
  ButtonInteraction,
  PermissionFlagsBits,
  GuildMember,
} from "discord.js";
import { fromMillis } from "../../utils/time.js";
import db from "../../models/index.js";
import type { CaseInstance } from "../../models/case.js";
import config from "../../config.js";
import { GENERIC_ISSUE } from "../../templates/errors.js";
import { validatePermissions } from "../../services/accessControl.js";
import { logger } from "../../utils/logger.js";

const { Case } = db;

const PAGE_SIZE = 10;

/**
 * Formats a single case instance into a field object for the embed.
 *
 * @param aCase - The case instance to format.
 * @returns An object containing the name and value for the embed field.
 */
function formatCaseRow(aCase: CaseInstance) {
  // Convert creation time to seconds for Discord timestamp
  const created = Math.floor(new Date(aCase.createdAt).getTime() / 1000);

  return {
    name: `**Case ${aCase.id}**`,
    value: `**Action: **${aCase.action}\n**Moderator:** <@${
      aCase.moderatorId
    }>\n${
      aCase.length != null ? `**Length: **${fromMillis(aCase.length)}\n` : ""
    }**Reason:** ${aCase.reason || "No reason provided"} — <t:${created}:D>\n`,
  };
}

/**
 * Fetches moderation logs for a user and builds the display embed.
 *
 * @param memberId - The ID of the member to fetch logs for.
 * @param username - The username to display in the embed title.
 * @param page - The page number to fetch (defaults to 1).
 * @returns An object containing the embed, total pages, current page, and a flag indicating if data was found.
 */
async function fetchLogsAndBuildEmbed(
  memberId: string,
  username: string,
  page: number = 1,
) {
  // Calculate offset based on page number and page size
  const offset = (page - 1) * PAGE_SIZE;

  // Fetch data with pagination
  const { count, rows } = await Case.findAndCountAll({
    where: { memberId, context: "discord" },
    order: [["id", "DESC"]],
    limit: PAGE_SIZE,
    offset,
  });

  // Handle case where no logs are found
  if (count === 0) {
    return {
      embed: new EmbedBuilder()
        .setColor(parseInt(config.colors.primary))
        .setTitle(`Modlogs for ${username}`)
        .setDescription("No cases found."),
      totalPages: 0,
      currentPage: 1,
      hasData: false,
    };
  }

  // Calculate total pages
  const totalPages = Math.max(1, Math.ceil(count / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);

  // Format each row into an embed field
  const fields = rows.map((c) => formatCaseRow(c));

  const embed = new EmbedBuilder()
    .setColor(parseInt(config.colors.primary))
    .setTitle(`Modlogs for ${username} (Page ${currentPage} of ${totalPages})`)
    .addFields(fields);

  return {
    embed,
    totalPages,
    currentPage,
    hasData: true,
  };
}

export default {
  deployOptions: { main: true, staff: true },
  data: new SlashCommandBuilder()
    .setName("modlogs")
    .setDescription("View a user's moderation logs")
    .addUserOption((option) =>
      option
        .setName("user")
        .setDescription("The user to view logs for")
        .setRequired(true),
    )
    .addIntegerOption((option) =>
      option
        .setName("page")
        .setDescription("Page number (10 logs per page)")
        .setMinValue(1),
    )
    .addBooleanOption((option) =>
      option
        .setName("ephemeral")
        .setDescription("Hide the results (Default=true)"),
    )
    .setContexts(InteractionContextType.Guild)
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers),

  async execute(interaction: ChatInputCommandInteraction) {
    const targetUser = interaction.options.getUser("user", true);
    const page = interaction.options.getInteger("page") ?? 1;
    const ephemeral = interaction.options.getBoolean("ephemeral") ?? true;

    // Defer reply to handle potential database delays
    if (ephemeral) {
      await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    } else {
      await interaction.deferReply();
    }

    const result = await validatePermissions(
      interaction,
      ["moderator"],
      "view modlogs",
    );
    if (!result.ok) {
      return await interaction.followUp(result.reply);
    }

    try {
      const { embed, totalPages, currentPage, hasData } =
        await fetchLogsAndBuildEmbed(targetUser.id, targetUser.username, page);

      // If no data, just show the empty embed without buttons
      if (!hasData) {
        return await interaction.followUp({
          embeds: [embed],
          flags: ephemeral ? MessageFlags.Ephemeral : undefined,
        });
      }

      // Create pagination buttons
      const nextPage = new ButtonBuilder()
        .setCustomId("nextPageLogs")
        .setEmoji("1422678651941556276")
        .setStyle(ButtonStyle.Primary);
      const previousPage = new ButtonBuilder()
        .setCustomId("previousPageLogs")
        .setEmoji("1422678671034023936")
        .setStyle(ButtonStyle.Primary);

      previousPage.setDisabled(currentPage === 1);
      nextPage.setDisabled(currentPage === totalPages);

      const actionRow = new ActionRowBuilder<ButtonBuilder>().addComponents(
        previousPage,
        nextPage,
      );

      // Send the initial response with embed and buttons
      const response = await interaction.followUp({
        embeds: [embed],
        components: [actionRow],
        flags: ephemeral ? MessageFlags.Ephemeral : undefined,
        withResponse: true,
      });

      let currentPageState = currentPage;

      // Collector to handle button clicks for pagination
      const collector = response.createMessageComponentCollector({
        time: 2 * 60 * 1000,
      });

      collector.on("collect", async (button: ButtonInteraction) => {
        try {
          const member = button.member as GuildMember;

          // Ensure only moderators can use the pagination buttons
          if (!member.permissions.has(PermissionFlagsBits.KickMembers)) {
            await button.reply({
              content: "You do not have permission to use these buttons.",
              flags: MessageFlags.Ephemeral,
            });
            return;
          }

          if (button.customId == "previousPageLogs") {
            currentPageState = Math.max(1, currentPageState - 1);
          } else if (button.customId == "nextPageLogs") {
            currentPageState = Math.min(totalPages, currentPageState + 1);
          }

          const { embed: newEmbed } = await fetchLogsAndBuildEmbed(
            targetUser.id,
            targetUser.username,
            currentPageState,
          );

          previousPage.setDisabled(currentPageState === 1);
          nextPage.setDisabled(currentPageState === totalPages);

          await button.update({
            embeds: [newEmbed],
            components: [actionRow],
          });

          collector.resetTimer();
        } catch {
          /* ignore */
        }
      });
    } catch (error) {
      logger.error("Error in modlogs command:", error);
      await interaction.followUp(GENERIC_ISSUE());
    }
  },
};
