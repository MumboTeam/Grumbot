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
import { GENERIC_ISSUE } from "../../templates/errors.js";

const { Case } = db;

export default {
  deployOptions: { main: true },
  data: new SlashCommandBuilder()
    .setName("unmute")
    .setDescription("Unmute a user")
    .addUserOption((option) =>
      option
        .setName("user")
        .setDescription("The user to unmute")
        .setRequired(true),
    )
    .addStringOption((option) =>
      option
        .setName("reason")
        .setDescription("The reason for the unmute")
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
        "unmute",
        targetUser,
      );
      if (!result.ok) {
        return await interaction.followUp(result.reply);
      }

      await Case.create({
        memberId: targetUser.id,
        moderatorId: interaction.user.id,
        action: "Unmute",
        reason: reason,
        context: "Discord",
      });

      await result.targetMember?.timeout(null, reason);

      const reply = new EmbedBuilder()
        .setColor(parseInt(config.colors.success))
        .setDescription(
          `<:succeed:1420296192302121001> ***${targetUser.username} was unmuted*** | ${reason}`,
        );

      if (interaction.channel?.isSendable()) {
        await interaction.channel.send({ embeds: [reply] });
      }
      await interaction.followUp(`Success`);
    } catch (error) {
      console.error("Error in unmute command:", error);
      await interaction.followUp(GENERIC_ISSUE());
    }
  },
};
