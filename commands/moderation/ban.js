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
    .setName("ban")
    .setDescription("Ban a user")
    .addUserOption((option) =>
      option.setName("user").setDescription("The user to ban").setRequired(true)
    )
    .addStringOption((option) =>
      option
        .setName("reason")
        .setDescription("The reason for the ban")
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

      const notebookMsg = await notebook(
        interaction.client,
        targetUser.username,
        targetUser.id,
        "Ban",
        reason
      );

      await caseTable.create({
        userId: targetUser.id,
        moderatorId: interaction.user.id,
        action: "Ban",
        reason: reason,
        notebook: notebookMsg.id,
      });

      // Build the responses
      const reply = new EmbedBuilder()
        .setColor(COLORS.SUCCESS)
        .setDescription(
          `<:succeed:1420296192302121001> ***${targetUser.username} was banned*** | ${reason}`
        );

      const dm = new EmbedBuilder()
        .setColor(COLORS.ALERT)
        .setDescription(
          `***You were banned from ${interaction.guild.name}*** | ${reason}`
        );

      // DM the user (if possible)
      try {
        await interaction.client.users.send(targetUser.id, { embeds: [dm] });
      } catch (error) {
        console.log(error);
      }

      await result.targetMember.ban({ reason: reason });

      await interaction.channel.send({ embeds: [reply] });
      try {
        await notebook(
          interaction.client,
          targetUser.username,
          targetUser.id,
          "ban",
          reason
        );

        await interaction.followUp(`Success`);
      } catch {
        await interaction.followUp(
          `Ban logged, but manual notebook entry needed`
        );
      }
    } catch (error) {
      console.error("Error in ban command:", error);
      const reply = new EmbedBuilder()
        .setColor(COLORS.ALERT)
        .setDescription(
          "<:fail:1420458665160478921> An error occurred while trying to ban the user."
        );
      await interaction.followUp({
        embeds: [reply],
        flags: MessageFlags.Ephemeral,
      });
    }
  },
};
