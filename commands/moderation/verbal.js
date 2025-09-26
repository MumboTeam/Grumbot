const {
  SlashCommandBuilder,
  InteractionContextType,
  MessageFlags,
  EmbedBuilder,
} = require("discord.js");
const { checkRoles } = require("../../utils/checkRoles");
const caseTable = require("../../models/case");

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
        .setColor(0x43b582)
        .setDescription(
          `<:succeed:1420296192302121001> ***Verbal for ${targetUser.username} logged*** | ${reason}`
        );

      await interaction.followUp({ embeds: [reply] });
    } catch (error) {
      console.error("Error in verbal command:", error);
      const reply = new EmbedBuilder()
        .setColor(0xf04a47)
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
