const {
  SlashCommandBuilder,
  InteractionContextType,
  MessageFlags,
  EmbedBuilder,
} = require("discord.js");
const { checkRoles } = require("../../utils/checkRoles");
const caseTable = require("../../models/case");
const { COLORS } = require("../../utils/constants");
const notebook = require("../../utils/notebook");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("verbal")
    .setDescription("Log a verbal")
    .addUserOption((option) =>
      option
        .setName("user")
        .setDescription("The user verbaled")
        .setRequired(true)
    )
    .addStringOption((option) =>
      option
        .setName("reason")
        .setDescription("The reason for the verbal")
        .setRequired(true)
    )
    .setContexts(InteractionContextType.Guild),
  async execute(interaction) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const targetUser = interaction.options.getUser("user");
    const reason = interaction.options.getString("reason");

    try {
      const result = await checkRoles(interaction, targetUser, "ban");
      if (!result.ok) {
        return await interaction.followUp(result.replyOptions);
      }

      await caseTable.create({
        userId: targetUser.id,
        moderatorId: interaction.user.id,
        action: "Verbal",
        reason: reason,
      });

      const reply = new EmbedBuilder()
        .setColor(COLORS.SUCCESS)
        .setDescription(
          `<:succeed:1420296192302121001> ***Verbal for ${targetUser.username} logged*** | ${reason}`
        );

      try {
        await notebook(
          interaction.client,
          targetUser.username,
          targetUser.id,
          "verbal",
          reason
        );

        await interaction.followUp({ embeds: [reply] });
      } catch (error) {
        console.error(error);
        await interaction.followUp(
          `Verbal logged, but manual notebook entry needed`
        );
      }
    } catch (error) {
      console.error("Error in verbal command:", error);
      const reply = new EmbedBuilder()
        .setColor(COLORS.ALERT)
        .setDescription(
          "<:fail:1420458665160478921> An error occurred while trying to log the verbal."
        );
      await interaction.followUp({
        embeds: [reply],
        flags: MessageFlags.Ephemeral,
      });
    }
  },
};
