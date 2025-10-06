const {
  SlashCommandBuilder,
  InteractionContextType,
  MessageFlags,
  EmbedBuilder,
  ButtonBuilder,
  ActionRowBuilder,
  ButtonStyle,
} = require("discord.js");
const Case = require("../../models/case");
const { colors } = require("../../config.json");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("modstats")
    .setDescription("View a moderator's stats")
    .addUserOption((option) =>
      option
        .setName("mod")
        .setDescription("The mod to view stats for (Default=self)")
    )
    .addBooleanOption((option) =>
      option
        .setName("ephemeral")
        .setDescription("Hide the results (Default=false)")
    )
    .setContexts(InteractionContextType.Guild),

  async execute(interaction) {
    const targetMod = interaction.options.getMember("mod") ?? interaction.member;
    const ephemeral = interaction.options.getBoolean("ephemeral") ?? false;

    if (ephemeral) {
      await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    } else {
      await interaction.deferReply();
    }

    try {
      const verbals = await Case.count({
        where: { moderatorId: targetMod.id, action: "Verbal" },
      });

      const warns = await Case.count({
        where: { moderatorId: targetMod.id, action: "Warn" },
      });

      const mutes = await Case.count({
        where: { moderatorId: targetMod.id, action: "Mute" },
      });

      const bans = await Case.count({
        where: { moderatorId: targetMod.id, action: "Ban" },
      });

      if (!verbals && !warns && !mutes && !bans) {
        console.log("No mod actions found");
        const embed = new EmbedBuilder()
          .setColor(parseInt(colors.primary))
          .setAuthor({
            name: targetMod.user.username,
            iconURL: targetMod.avatarURL() ?? targetMod.user.avatarURL(),
          })
          .setTitle("No mod actions found :pensive:");
        console.log("test print 2")
        return await interaction.followUp({
          embeds: [embed],
          flags: MessageFlags.Ephemeral,
        });
      }

      const embed = new EmbedBuilder()
        .setColor(parseInt(colors.primary))
        .setAuthor({
          name: targetMod.user.username,
          iconURL: targetMod.avatarURL() ?? targetMod.user.avatarURL(),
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
          }
        );

      await interaction.followUp({
        embeds: [embed],
        flags: ephemeral ? MessageFlags.Ephemeral : null,
      });
    } catch (error) {
      console.error("Error in modstats command:\n", error);
      const reply = new EmbedBuilder()
        .setColor(parseInt(colors.alert))
        .setDescription(
          "<:fail:1420458665160478921> An error occurred while fetching modstats"
        );
      await interaction.followUp({
        embeds: [reply],
      });
    }
  },
};
