import {
  SlashCommandBuilder,
  InteractionContextType,
  MessageFlags,
  EmbedBuilder,
  ChatInputCommandInteraction,
  PermissionFlagsBits,
} from "discord.js";
import { validatePermissions } from "../../services/accessControl.js";
import db from "../../models/index.js";
import config from "../../config.js";
import logNotebook from "../../notebooks/dcNotebook.js";
import { GENERIC_ISSUE } from "../../templates/errors.js";

const { Case, Member } = db;

export default {
  deployOptions: { main: true },
  data: new SlashCommandBuilder()
    .setName("ban")
    .setDescription("Ban a user")
    .addUserOption((option) =>
      option
        .setName("user")
        .setDescription("The user to ban")
        .setRequired(true),
    )
    .addStringOption((option) =>
      option
        .setName("reason")
        .setDescription("The reason for the ban")
        .setRequired(true),
    )
    .setContexts(InteractionContextType.Guild)
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers),

  async execute(interaction: ChatInputCommandInteraction) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const targetUser = interaction.options.getUser("user", true);
    const reason = interaction.options.getString("reason", true);

    try {
      const result = await validatePermissions(
        interaction,
        ["moderator"],
        "ban",
        targetUser,
      );
      if (!result.ok) {
        return await interaction.followUp(result.reply);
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

      const notebookMsg = await logNotebook(
        interaction.client,
        interaction.user.id,
        targetUser.username,
        targetUser.id,
        "Ban",
        reason,
      );

      await Case.create({
        memberId: targetUser.id,
        moderatorId: interaction.user.id,
        action: "Ban",
        reason: reason,
        notebookMsgId: notebookMsg.id,
        context: "Discord",
      });

      // Build the responses
      const reply = new EmbedBuilder()
        .setColor(parseInt(config.colors.success))
        .setDescription(
          `<:succeed:1420296192302121001> ***${targetUser.username} was banned*** | ${reason}`,
        );

      const dm = new EmbedBuilder()
        .setColor(parseInt(config.colors.alert))
        .setDescription(
          `***You were banned from ${interaction.guild!.name}*** | ${reason}`,
        );

      // DM the user (if possible)
      try {
        await interaction.client.users.send(targetUser.id, { embeds: [dm] });
      } catch (error) {
        console.log(error);
      }

      await interaction.guild!.members.ban(targetUser.id, { reason: reason });

      if (interaction.channel?.isSendable()) {
        await interaction.channel.send({ embeds: [reply] });
      }

      await interaction.followUp(`Success`);
    } catch (error) {
      console.error("Error in ban command:", error);
      await interaction.followUp(GENERIC_ISSUE());
    }
  },
};
