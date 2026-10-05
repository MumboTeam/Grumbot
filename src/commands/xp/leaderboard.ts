import {
  SlashCommandBuilder,
  ChatInputCommandInteraction,
  MessageFlags,
  EmbedBuilder,
  ButtonBuilder,
  ActionRowBuilder,
  ButtonStyle,
  ButtonInteraction,
} from "discord.js";
import { Op } from "sequelize";
import db from "../../models/index.js";
import config from "../../config.js";
import { levelForXp } from "../../xp/index.js";

const { Member } = db;
const PAGE_SIZE = 10;

async function fetchLeaderboardAndBuildEmbed(
  targetUserId: string,
  guildIconURL: string | undefined,
  page: number = 1,
) {
  const limit = PAGE_SIZE;
  const offset = (page - 1) * limit;

  const count = await Member.count({
    where: { xp: { [Op.gt]: 0 }, inServer: true },
  });

  const totalPages = Math.max(1, Math.ceil(count / limit));
  const currentPage = Math.min(page, totalPages);

  const leaderboard = await Member.findAll({
    where: { xp: { [Op.gt]: 0 }, inServer: true },
    order: [["xp", "DESC"]],
    limit,
    offset,
  });

  const leaderboardText = leaderboard
    .map((entry, index) => {
      const entryRank = offset + index + 1;
      const level = levelForXp(entry.xp || 0);
      const target = entry.id === targetUserId;
      return `**${entryRank})** ${target ? "**" : ""}Lv. ${level} - <@${entry.id}> (${entry.xp?.toLocaleString()} XP)${target ? "**" : ""}`;
    })
    .join("\n");

  const embed = new EmbedBuilder()
    .setColor(parseInt(config.colors.primary))
    .setAuthor({
      name: "Leaderboard!",
      iconURL: guildIconURL,
    })
    .setDescription(leaderboardText || "No users found.")
    .setFooter({
      text: `Page ${currentPage} of ${totalPages}`,
    });

  return {
    embed,
    totalPages,
    currentPage,
    hasData: count > 0,
  };
}

export default {
  deployOptions: { global: true },
  data: new SlashCommandBuilder()
    .setName("leaderboard")
    .setDescription("View the leaderboard!")
    .addUserOption((option) =>
      option
        .setName("user")
        .setDescription("The user whose position to show (Default=self)")
        .setRequired(false),
    )
    .addNumberOption((option) =>
      option
        .setName("page")
        .setDescription("The page of the leaderboard to show")
        .setMinValue(1)
        .setRequired(false),
    ),

  async execute(interaction: ChatInputCommandInteraction) {
    const targetUser = interaction.options.getUser("user") ?? interaction.user;

    const ephemeral = interaction.channelId !== config.rankCheckChannelId;
    if (ephemeral) {
      await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    } else {
      await interaction.deferReply();
    }

    const [member] = await Member.findOrCreate({
      where: { id: targetUser.id },
      defaults: { id: targetUser.id, username: targetUser.username },
    });

    // Determine the page
    let page = interaction.options.getNumber("page");
    if (!page) {
      const rank =
        (await Member.count({
          where: {
            xp: {
              [Op.gt]: member.xp || 0,
            },
            inServer: true,
          },
        })) + 1;

      page = Math.ceil(rank / PAGE_SIZE) || 1;
    }

    const { embed, totalPages, currentPage, hasData } =
      await fetchLeaderboardAndBuildEmbed(
        targetUser.id,
        interaction.guild?.iconURL() ?? undefined,
        page,
      );

    if (!hasData || totalPages <= 1) {
      return await interaction.followUp({
        embeds: [embed],
      });
    }

    const nextPage = new ButtonBuilder()
      .setCustomId("nextPageTop")
      .setEmoji("1422678651941556276")
      .setStyle(ButtonStyle.Primary);
    const previousPage = new ButtonBuilder()
      .setCustomId("previousPageTop")
      .setEmoji("1422678671034023936")
      .setStyle(ButtonStyle.Primary);
    const website = new ButtonBuilder()
      .setLabel("View the website!")
      .setURL("https://grum.bot.nu/discord/leaderboard")
      .setStyle(ButtonStyle.Link);

    previousPage.setDisabled(currentPage === 1);
    nextPage.setDisabled(currentPage === totalPages);

    const actionRow = new ActionRowBuilder<ButtonBuilder>().addComponents(
      previousPage,
      nextPage,
      website,
    );

    const response = await interaction.followUp({
      embeds: [embed],
      components: [actionRow],
      withResponse: true,
    });

    let currentPageState = currentPage;

    const collector = response.createMessageComponentCollector({
      time: 2 * 60 * 1000,
    });

    collector.on("collect", async (button: ButtonInteraction) => {
      try {
        if (button.customId === "previousPageTop") {
          currentPageState = Math.max(1, currentPageState - 1);
        } else if (button.customId === "nextPageTop") {
          currentPageState = Math.min(totalPages, currentPageState + 1);
        }

        const { embed: newEmbed } = await fetchLeaderboardAndBuildEmbed(
          targetUser.id,
          interaction.guild?.iconURL() ?? undefined,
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

    collector.on("end", async () => {
      try {
        previousPage.setDisabled(true);
        nextPage.setDisabled(true);
        await response.edit({
          components: [actionRow],
        });
      } catch {
        /* ignore */
      }
    });
  },
};
