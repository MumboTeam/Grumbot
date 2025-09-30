const {
  SlashCommandBuilder,
  InteractionContextType,
  MessageFlags,
  EmbedBuilder,
} = require("discord.js");
const { toMillis, fromMillis } = require("../../utils/time");
const { checkRoles } = require("../../utils/checkRoles");
const caseTable = require("../../models/case");
const { COLORS } = require("../../utils/constants");
const notebook = require("../../utils/notebook");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("mute")
    .setDescription("Mute a user")
    .addUserOption((option) =>
      option
        .setName("user")
        .setDescription("The user to mute")
        .setRequired(true)
    )
    .addStringOption((option) =>
      option
        .setName("duration")
        .setDescription("The duration of the mute. Ex: 5m, 3h, 1d")
        .setRequired(true)
    )
    .addStringOption((option) =>
      option
        .setName("reason")
        .setDescription("The reason for the mute")
        .setRequired(true)
    )
    .setContexts(InteractionContextType.Guild),

  async execute(interaction) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const targetUser = interaction.options.getUser("user");
    const duration = toMillis(interaction.options.getString("duration"));
    const reason = interaction.options.getString("reason");

    try {
      const result = await checkRoles(interaction, targetUser, "mute");
      if (!result.ok) {
        return await interaction.followUp(result.replyOptions);
      }

      const notebookMsg = await notebook(
        interaction.client,
        targetUser.username,
        targetUser.id,
        "Mute",
        reason,
        fromMillis(duration)
      );

      await caseTable.create({
        userId: targetUser.id,
        moderatorId: interaction.user.id,
        action: "Mute",
        length: fromMillis(duration),
        reason: reason,
        notebook: notebookMsg.id,
      });

      // Build the responses
      const reply = new EmbedBuilder()
        .setColor(COLORS.SUCCESS)
        .setDescription(
          `<:succeed:1420296192302121001> ***${
            targetUser.username
          } was muted*** | ${reason ?? "No reason provided"}`
        );

      const dm = new EmbedBuilder()
        .setColor(COLORS.ALERT)
        .setDescription(
          `You were muted in ${interaction.guild.name} for ${fromMillis(
            duration
          )}${reason != null ? ` | ${reason}` : ""}`
        );

      // DM the user (if possible)
      try {
        await interaction.client.users.send(targetUser.id, { embeds: [dm] });
      } catch (error) {
        console.log(error);
      }

      // Mute them
      await result.targetMember.timeout(duration, reason);

      // Send the feedback
      await interaction.channel.send({ embeds: [reply] });
      await interaction.followUp(`Success`);
    } catch (error) {
      console.error("Error in mute command:", error);
      const reply = new EmbedBuilder()
        .setColor(COLORS.ALERT)
        .setDescription(
          "<:fail:1420458665160478921> An error occurred while trying to mute the user."
        );
      await interaction.followUp({
        embeds: [reply],
        flags: MessageFlags.Ephemeral,
      });
    }
  },
};
