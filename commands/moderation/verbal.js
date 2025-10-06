const {
  SlashCommandBuilder,
  InteractionContextType,
  MessageFlags,
  EmbedBuilder,
} = require("discord.js");
const { checkRoles } = require("../../utils/checkRoles");
const Case = require("../../models/case");
const Member = require("../../models/member");
const { colors } = require("../../config.json");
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

      // Ensure both the target and moderator exist in the database
      await Promise.all([
        Member.findOrCreate({
          where: { id: targetUser.id, username: targetUser.username },
        }),
        Member.findOrCreate({
          where: {
            id: interaction.user.id,
            username: interaction.user.username,
          },
        }),
      ]);

      const notebookMsg = await notebook(
        interaction.client,
        targetUser.username,
        targetUser.id,
        "Verbal",
        reason
      );

      await Case.create({
        memberId: targetUser.id,
        moderatorId: interaction.user.id,
        action: "Verbal",
        reason: reason,
        notebookMsgId: notebookMsg.id,
      });

      const reply = new EmbedBuilder()
        .setColor(parseInt(colors.success))
        .setDescription(
          `<:succeed:1420296192302121001> ***Verbal for ${targetUser.username} logged*** | ${reason}`
        );

      await interaction.followUp({ embeds: [reply] });
    } catch (error) {
      console.error("Error in verbal command:", error);
      const reply = new EmbedBuilder()
        .setColor(parseInt(colors.alert))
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
