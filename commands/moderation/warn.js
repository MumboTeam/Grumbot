const {
  SlashCommandBuilder,
  InteractionContextType,
  MessageFlags,
  EmbedBuilder,
} = require("discord.js");
const { toMillis, fromMillis } = require("../../utils/time");
const { checkRoles } = require("../../utils/checkRoles");
const Case = require("../../models/case");
const Member = require("../../models/member");
const { colors } = require("../../config.json");
const notebook = require("../../utils/notebook");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("warn")
    .setDescription("warn a user")
    .addUserOption((option) =>
      option
        .setName("user")
        .setDescription("The user to waran")
        .setRequired(true)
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
      const result = await checkRoles(interaction, targetUser, "warn");
      if (!result.ok) {
        return await interaction.followUp(result.replyOptions);
      }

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
        "Warn",
        reason
      );

      await Case.create({
        memberId: targetUser.id,
        moderatorId: interaction.user.id,
        action: "Warn",
        reason: reason,
        notebookMsgId: notebookMsg.id,
      });

      // Build the responses
      const reply = new EmbedBuilder()
        .setColor(parseInt(colors.success))
        .setDescription(
          `<:succeed:1420296192302121001> ***${targetUser.username} was warned*** | ${reason}`
        );

      const dm = new EmbedBuilder()
        .setColor(parseInt(colors.alert))
        .setDescription(
          `***You were were warned in ${interaction.guild.name}*** | ${reason}`
        );

      // DM the user (if possible)
      try {
        await interaction.client.users.send(targetUser.id, { embeds: [dm] });
      } catch (error) {
        console.log(`Could not DM ${targetUser.username}`);
      }

      await interaction.channel.send({ embeds: [reply] });

      await interaction.followUp(`Success`);
    } catch (error) {
      console.error("Error in warn command:", error);
      const reply = new EmbedBuilder()
        .setColor(parseInt(colors.alert))
        .setDescription(
          "<:fail:1420458665160478921> An error occurred while trying to warn the user."
        );
      await interaction.followUp({
        embeds: [reply],
        flags: MessageFlags.Ephemeral,
      });
    }
  },
};
