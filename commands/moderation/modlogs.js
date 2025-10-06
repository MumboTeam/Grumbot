const {
  SlashCommandBuilder,
  InteractionContextType,
  MessageFlags,
  EmbedBuilder,
  ButtonBuilder,
  ActionRowBuilder,
  ButtonStyle,
} = require("discord.js");
const {fromMillis} = require("../../utils/time");
const Case = require("../../models/case");
const { colors } = require("../../config.json");

const PAGE_SIZE = 10;

function formatCaseRow(aCase) {
  const created = Math.floor(new Date(aCase.createdAt).getTime() / 1000);

  return {
    name: `**Case ${aCase.id}**`,
    value: `**Type: **${aCase.action}\n**Moderator:** <@${
      aCase.moderatorId
    }>\n${
      aCase.length != null ? `**Length: **${fromMillis(aCase.length)}\n` : ""
    }**Reason:** ${aCase.reason || "No reason provided"} — <t:${created}:D>\n`,
  };
}

async function fetchLogsAndBuildEmbed(memberId, username, page = 1) {
  const offset = (page - 1) * PAGE_SIZE;
  
  const { count, rows } = await Case.findAndCountAll({
    where: { memberId },
    order: [["id", "DESC"]],
    limit: PAGE_SIZE,
    offset,
  });

  if (count === 0) {
    return {
      embed: new EmbedBuilder()
        .setColor(parseInt(colors.primary))
        .setTitle(`Modlogs for ${username}`)
        .setDescription("No cases found."),
      totalPages: 0,
      currentPage: 1,
      hasData: false
    };
  }

  const totalPages = Math.max(1, Math.ceil(count / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const fields = rows.map((c) => formatCaseRow(c));

  const embed = new EmbedBuilder()
    .setColor(parseInt(colors.primary))
    .setTitle(
      `Modlogs for ${username} (Page ${currentPage} of ${totalPages})`
    )
    .addFields(fields);

  return {
    embed,
    totalPages,
    currentPage,
    hasData: true
  };
}

module.exports = {
  data: new SlashCommandBuilder()
    .setName("modlogs")
    .setDescription("View a user's moderation logs")
    .addUserOption((option) =>
      option
        .setName("user")
        .setDescription("The user to view logs for")
        .setRequired(true)
    )
    .addIntegerOption((option) =>
      option
        .setName("page")
        .setDescription("Page number (10 logs per page)")
        .setMinValue(1)
    )
    .addBooleanOption((option) =>
      option
        .setName("ephemeral")
        .setDescription("Hide the results (Default=true)")
    )
    .setContexts(InteractionContextType.Guild),

  async execute(interaction) {
    const targetUser = interaction.options.getUser("user");
    const page = interaction.options.getInteger("page") ?? 1;
    const ephemeral =
      interaction.options.getBoolean("ephemeral") !== null
        ? interaction.options.getBoolean("ephemeral")
        : true;

    if (ephemeral) {
      await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    } else {
      await interaction.deferReply();
    }

    try {
      const { embed, totalPages, currentPage, hasData } = await fetchLogsAndBuildEmbed(
        targetUser.id,
        targetUser.username,
        page
      );

      if (!hasData) {
        return await interaction.followUp({
          embeds: [embed],
          flags: MessageFlags.Ephemeral,
        });
      }

      const nextPage = new ButtonBuilder()
        .setCustomId("nextPageLogs")
        .setEmoji("1422678651941556276")
        .setStyle(ButtonStyle.Primary);
      const previousPage = new ButtonBuilder()
        .setCustomId("previousPageLogs")
        .setEmoji("1422678671034023936")
        .setStyle(ButtonStyle.Primary);

      const actionRow = new ActionRowBuilder().addComponents(
        previousPage,
        nextPage
      );

      const response = await interaction.followUp({
        embeds: [embed],
        components: [actionRow],
        flags: ephemeral ? MessageFlags.Ephemeral : null,
        withResponse: true,
      });

      let currentPageState = currentPage; // I feel like I'm defining this twice, but can't think of a better way
      
      const collector = response.createMessageComponentCollector({
        time: 120000,
      });
      collector.on("collect", async (button) => {
        if (button.customId == "previousPageLogs") {
          currentPageState = Math.max(1, currentPageState - 1);
          const { embed: newEmbed } = await fetchLogsAndBuildEmbed(
            targetUser.id,
            targetUser.username,
            currentPageState
          );
          await button.update({ embeds: [newEmbed] });
        } else if (button.customId == "nextPageLogs") {
          currentPageState = Math.min(totalPages, currentPageState + 1);
          const { embed: newEmbed } = await fetchLogsAndBuildEmbed(
            targetUser.id,
            targetUser.username,
            currentPageState
          );
          await button.update({ embeds: [newEmbed] });
        }
      });
    } catch (error) {
      console.error("Error in modlogs command:", error);
      const reply = new EmbedBuilder()
        .setColor(parseInt(colors.alert))
        .setDescription(
          "<:fail:1420458665160478921> An error occurred while fetching modlogs."
        );
      await interaction.followUp({
        embeds: [reply],
      });
    }
  },
};
