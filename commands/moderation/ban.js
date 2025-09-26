const {
  SlashCommandBuilder,
  InteractionContextType,
  MessageFlags,
  EmbedBuilder,
} = require("discord.js");
const { toMillis, fromMillis } = require("../../utils/time");
const { checkRoles } = require("../../utils/checkRoles");
const caseTable = require("../../models/case");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("ban")
    .setDescription("Ban a user")
    .addUserOption((option) =>
      option.setName("user").setDescription("The user to ban").setRequired(true)
    )
    .addStringOption((option) =>
      option.setName("reason").setDescription("The reason for the ban")
    )
    .setContexts(InteractionContextType.Guild),

  async execute(interaction) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const targetUser = interaction.options.getUser("user");
    const reason =
      interaction.options.getString("reason") ?? "No reason provided";

    try {
      const result = await checkRoles(interaction, targetUser, "ban");
      if (!result.ok) {
        return await interaction.followUp(result.replyOptions);
      }

      await caseTable.create({
        userId: targetUser.id,
        moderatorId: interaction.user.id,
        action: "Ban",
        reason: reason,
      });

      // Build the responses
      const reply = new EmbedBuilder()
        .setColor(0x43b582)
        .setDescription(
          `<:succeed:1420296192302121001> ***${targetUser.username} was banned*** | ${reason}`
        );

      const dm = new EmbedBuilder()
        .setColor(0xf04a47)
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
      await interaction.followUp(`Success`);
    } catch (error) {
      console.error("Error in ban command:", error);
      const reply = new EmbedBuilder()
        .setColor(0xf04a47)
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
