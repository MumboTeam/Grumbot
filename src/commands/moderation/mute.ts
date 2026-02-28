import {
  SlashCommandBuilder,
  InteractionContextType,
  MessageFlags,
  EmbedBuilder,
  ChatInputCommandInteraction,
  PermissionFlagsBits,
} from "discord.js";
import { toMillis, fromMillis } from "../../utils/time.js";
import { validatePermissions } from "../../services/accessControl.js";
import db from "../../models/index.js";
import config from "../../config.js";
import logNotebook from "../../notebooks/dcNotebook.js";
import { INVALID_DURRATION, GENERIC_ISSUE } from "../../templates/errors.js";

const { Case, Member } = db;

export default {
  deployOptions: { main: true },
  data: new SlashCommandBuilder()
    .setName("mute")
    .setDescription("Mute a user")
    .addUserOption((option) =>
      option
        .setName("user")
        .setDescription("The user to mute")
        .setRequired(true),
    )
    .addStringOption((option) =>
      option
        .setName("duration")
        .setDescription("The duration of the mute. Ex: 5m, 3h, 1d")
        .setRequired(true),
    )
    .addStringOption((option) =>
      option
        .setName("reason")
        .setDescription("The reason for the mute")
        .setRequired(true),
    )
    .setContexts(InteractionContextType.Guild)
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers),

  async execute(interaction: ChatInputCommandInteraction) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const targetUser = interaction.options.getUser("user", true);
    const duration = toMillis(interaction.options.getString("duration", true));
    const reason = interaction.options.getString("reason", true);

    try {
      const result = await validatePermissions(
        interaction,
        ["moderator"],
        "mute",
        targetUser,
      );
      if (!result.ok) {
        return await interaction.followUp(result.reply);
      }

      if (duration === null) {
        return await interaction.followUp(INVALID_DURRATION());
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
        "Mute",
        reason,
        fromMillis(duration),
      );

      await Case.create({
        memberId: targetUser.id,
        moderatorId: interaction.user.id,
        action: "Mute",
        length: duration,
        reason: reason,
        notebookMsgId: notebookMsg.id,
        context: "Discord",
      });

      // Build the responses
      const reply = new EmbedBuilder()
        .setColor(parseInt(config.colors.success))
        .setDescription(
          `<:succeed:1420296192302121001> ***${
            targetUser.username
          } was muted*** | ${reason ?? "No reason provided"}`,
        );

      const dm = new EmbedBuilder()
        .setColor(parseInt(config.colors.alert))
        .setDescription(
          `You were muted in ${interaction.guild!.name} for ${fromMillis(
            duration,
          )}${reason != null ? ` | ${reason}` : ""}`,
        );

      // DM the user (if possible)
      try {
        await interaction.client.users.send(targetUser.id, { embeds: [dm] });
      } catch (error) {
        console.log(error);
      }

      // Mute them
      await result.targetMember?.timeout(duration, reason);

      // Send the feedback
      if (interaction.channel?.isSendable()) {
        await interaction.channel.send({ embeds: [reply] });
      }
      await interaction.followUp(`Success`);
    } catch (error) {
      console.error("Error in mute command:", error);
      await interaction.followUp(GENERIC_ISSUE());
    }
  },
};
