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
    .setName("warn")
    .setDescription("warn a user")
    .addUserOption((option) =>
      option
        .setName("user")
        .setDescription("The user to warn")
        .setRequired(true),
    )
    .addStringOption((option) =>
      option
        .setName("reason")
        .setDescription("The reason for the warn")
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
        "warn",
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
        "Warn",
        reason,
      );

      await Case.create({
        memberId: targetUser.id,
        moderatorId: interaction.user.id,
        action: "Warn",
        reason: reason,
        notebookMsgId: notebookMsg.id,
        context: "Discord",
      });

      // Build the responses
      const reply = new EmbedBuilder()
        .setColor(parseInt(config.colors.success))
        .setDescription(
          `<:succeed:1420296192302121001> ***${targetUser.username} was warned*** | ${reason}`,
        );

      const dm = new EmbedBuilder()
        .setColor(parseInt(config.colors.alert))
        .setDescription(
          `***You were were warned in ${interaction.guild!.name}*** | ${reason}`,
        );

      // DM the user (if possible)
      try {
        await interaction.client.users.send(targetUser.id, { embeds: [dm] });
      } catch (error) {
        console.error(`Could not DM ${targetUser.username}`, error);
      }

      if (interaction.channel?.isSendable()) {
        await interaction.channel.send({ embeds: [reply] });
      }

      await interaction.followUp(`Success`);
    } catch (error) {
      console.error("Error in warn command:", error);
      await interaction.followUp(GENERIC_ISSUE());
    }
  },
};
