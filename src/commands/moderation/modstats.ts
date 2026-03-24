import {
  SlashCommandBuilder,
  InteractionContextType,
  MessageFlags,
  EmbedBuilder,
  ChatInputCommandInteraction,
  GuildMember,
  PermissionFlagsBits,
} from "discord.js";
import db from "../../models/index.js";
import config from "../../config.js";
import { GENERIC_ISSUE } from "../../templates/errors.js";
import { validatePermissions } from "../../services/accessControl.js";
import { logger } from "../../utils/logger.js";

const { Case } = db;

export default {
  deployOptions: { main: true, staff: true },
  data: new SlashCommandBuilder()
    .setName("modstats")
    .setDescription("View a moderator's stats")
    .addUserOption((option) =>
      option
        .setName("mod")
        .setDescription("The mod to view stats for (Default=self)"),
    )
    .addBooleanOption((option) =>
      option
        .setName("ephemeral")
        .setDescription("Hide the results (Default=false)"),
    )
    .setContexts(InteractionContextType.Guild)
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers),

  async execute(interaction: ChatInputCommandInteraction) {
    const targetMod =
      (interaction.options.getMember("mod") as GuildMember) ??
      (interaction.member as GuildMember);
    const ephemeral = interaction.options.getBoolean("ephemeral") ?? false;

    if (ephemeral) {
      await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    } else {
      await interaction.deferReply();
    }

    const result = await validatePermissions(
      interaction,
      ["moderator"],
      "check modstats",
    );
    if (!result.ok) {
      return await interaction.followUp(result.reply);
    }

    try {
      const verbals = await Case.count({
        where: {
          moderatorId: targetMod.id,
          action: "Verbal",
          context: "Discord",
        },
      });

      const warns = await Case.count({
        where: {
          moderatorId: targetMod.id,
          action: "Warn",
          context: "Discord",
        },
      });

      const mutes = await Case.count({
        where: {
          moderatorId: targetMod.id,
          action: "Mute",
          context: "Discord",
        },
      });

      const bans = await Case.count({
        where: { moderatorId: targetMod.id, action: "Ban", context: "Discord" },
      });

      if (!verbals && !warns && !mutes && !bans) {
        const embed = new EmbedBuilder()
          .setColor(parseInt(config.colors.primary))
          .setAuthor({
            name: targetMod.user.username,
            iconURL:
              targetMod.avatarURL() ?? targetMod.user.avatarURL() ?? undefined,
          })
          .setTitle("No mod actions found :pensive:");

        return await interaction.followUp({
          embeds: [embed],
          ephemeral: ephemeral,
        });
      }

      const embed = new EmbedBuilder()
        .setColor(parseInt(config.colors.primary))
        .setAuthor({
          name: targetMod.user.username,
          iconURL:
            targetMod.avatarURL() ?? targetMod.user.avatarURL() ?? undefined,
        })
        .setTitle("Mod Stats")
        .addFields(
          { name: "Verbals", value: verbals.toString() },
          { name: "Warns", value: warns.toString() },
          { name: "Mutes", value: mutes.toString() },
          { name: "Bans", value: bans.toString() },
          {
            name: "Total",
            value: (verbals + warns + mutes + bans).toString(),
          },
        );

      await interaction.followUp({
        embeds: [embed],
        ephemeral: ephemeral,
      });
    } catch (error) {
      logger.error("Error in modstats command:\n", error);
      await interaction.followUp(GENERIC_ISSUE());
    }
  },
};
