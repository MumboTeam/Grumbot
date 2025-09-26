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
    .setName("unmute")
    .setDescription("Unmute a user")
    .addUserOption((option) =>
      option
        .setName("user")
        .setDescription("The user to unmute")
        .setRequired(true)
    )
    .addStringOption((option) =>
      option.setName("reason").setDescription("The reason for the unmute")
    )
    .setContexts(InteractionContextType.Guild),

  async execute(interaction) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const targetUser = interaction.options.getUser("user");
    const reason =
      interaction.options.getString("reason") ?? "No reason provided";

    try {
      const result = await checkRoles(interaction, targetUser, "unmute");
      if (!result.ok) {
        return await interaction.followUp(result.replyOptions);
      }

      await caseTable.create({
        userId: targetUser.id,
        moderatorId: interaction.user.id,
        action: "Unmute",
        reason: reason,
      });

      await result.targetMember.timeout(null, reason);

      const reply = new EmbedBuilder()
        .setColor(0x43b582)
        .setDescription(
          `<:succeed:1420296192302121001> ***${targetUser.username} was unmuted*** | ${reason}`
        );
      await interaction.channel.send({ embeds: [reply] });
      await interaction.followUp(`Success`);
    } catch (error) {
      console.error("Error in unmute command:", error);
      const reply = new EmbedBuilder()
        .setColor(0xf04a47)
        .setDescription(
          "<:fail:1420458665160478921> An error occurred while trying to unmute the user."
        );
      await interaction.followUp({
        embeds: [reply],
        flags: MessageFlags.Ephemeral,
      });
    }
  },
};
