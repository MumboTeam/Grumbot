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
    .setName("verbal")
    .setDescription("Log a verbal")
    .addUserOption((option) =>
      option
        .setName("user")
        .setDescription("The user verbaled")
        .setRequired(true),
    )
    .addStringOption((option) =>
      option
        .setName("reason")
        .setDescription("The reason for the verbal")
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
        "verbal",
        targetUser,
      );
      if (!result.ok) {
        return await interaction.followUp(result.reply);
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

      const notebookMsg = await logNotebook(
        interaction.client,
        interaction.user.id,
        targetUser.username,
        targetUser.id,
        "Verbal",
        reason,
      );

      await Case.create({
        memberId: targetUser.id,
        moderatorId: interaction.user.id,
        action: "Verbal",
        reason: reason,
        notebookMsgId: notebookMsg.id,
        context: "Discord",
      });

      const reply = new EmbedBuilder()
        .setColor(parseInt(config.colors.success))
        .setDescription(
          `<:succeed:1420296192302121001> ***Verbal for ${targetUser.username} logged*** | ${reason}`,
        );

      await interaction.followUp({ embeds: [reply], ephemeral: true });
    } catch (error) {
      console.error("Error in verbal command:", error);
      await interaction.followUp(GENERIC_ISSUE());
    }
  },
};
