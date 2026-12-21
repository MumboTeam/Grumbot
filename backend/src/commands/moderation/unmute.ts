import {
  SlashCommandBuilder,
  InteractionContextType,
  MessageFlags,
  EmbedBuilder,
  ChatInputCommandInteraction,
  PermissionFlagsBits,
} from "discord.js";
import { validatePermissions } from "../../services/accessControl.js";
import { executeModerationAction } from "../../services/commands/moderationService.js";
import config from "../../config.js";
import { GENERIC_ISSUE } from "../../templates/errors.js";
import { logger } from "../../utils/logger.js";
import type { Permission } from "../../utils/permissions.js";

export default {
  deployOptions: { main: true, staff: true },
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
    .addStringOption((option) =>
      option
        .setName("context")
        .setDescription("Where to log the unmute (default: Discord)")
        .addChoices(
          { name: "Discord", value: "discord" },
          { name: "Spooncraft", value: "spooncraft" },
          { name: "Events", value: "events" },
        )
        .setRequired(false),
    )
    .setContexts(InteractionContextType.Guild)
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers),

  async execute(interaction: ChatInputCommandInteraction) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const targetUser = interaction.options.getUser("user", true);
    const reason = interaction.options.getString("reason", true);
    const context = interaction.options.getString("context") || "discord";

    try {
      const requiredPerms: Permission[] =
        context === "spooncraft"
          ? ["spooncraft"]
          : context === "events"
            ? ["events"]
            : ["moderator"];

      const result = await validatePermissions(
        interaction,
        requiredPerms,
        "unmute",
        targetUser,
      );
      if (!result.ok) {
        return await interaction.followUp(result.reply);
      }

      const actionResult = await executeModerationAction({
        client: interaction.client,
        action: "unmute",
        context: context as "discord" | "spooncraft" | "events",
        reason: reason,
        targetId: targetUser.id,
        targetSource: "discord",
        moderatorId: interaction.user.id,
        moderatorSource: "discord",
      });

      if (!actionResult.success) {
        return await interaction.followUp({ content: actionResult.error });
      }

      const reply = new EmbedBuilder()
        .setColor(parseInt(config.colors.success))
        .setDescription(actionResult.replyMessage!);

      if (interaction.channel?.isSendable()) {
        await interaction.channel.send({ embeds: [reply] });
      }
      await interaction.followUp(
        `Success ${actionResult.dm ? "" : "\n-# No DM was sent"}`,
      );
      logger.info(
        `/${interaction.commandName} - ${targetUser.username} was unmuted on ${context} | ${reason}`,
        {
          user: `${interaction.user.username} (${interaction.user.id})`,
          guild: `${interaction.guild?.name ?? "DM"}${interaction.guildId ? ` (${interaction.guildId})` : ""}`,
        },
      );
    } catch (error) {
      logger.error("Error in unmute command:", error);
      await interaction.followUp(GENERIC_ISSUE());
    }
  },
};
