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
import { executeModerationAction } from "../../services/commands/moderationService.js";
import config from "../../config.js";
import { INVALID_DURRATION, GENERIC_ISSUE } from "../../templates/errors.js";
import { logger } from "../../utils/logger.js";
import type { Permission } from "../../utils/permissions.js";

export default {
  deployOptions: { main: true, staff: true },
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
    .addStringOption((option) =>
      option
        .setName("context")
        .setDescription("Where to log the mute (default: Discord)")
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
    const durationStr = interaction.options.getString("duration", true);
    const duration = toMillis(durationStr);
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
        "mute",
        targetUser,
      );
      if (!result.ok) {
        return await interaction.followUp(result.reply);
      }

      if (duration === null) {
        logger.warn(
          `/${interaction.commandName} - Invalid duration specified ("${durationStr}")`,
          {
            user: `${interaction.user.username} (${interaction.user.id})`,
            guild: `${interaction.guild?.name ?? "DM"}${interaction.guildId ? ` (${interaction.guildId})` : ""}`,
          },
        );
        return await interaction.followUp(INVALID_DURRATION());
      }

      const actionResult = await executeModerationAction({
        client: interaction.client,
        action: "mute",
        context: context as "discord" | "spooncraft" | "events",
        reason: reason,
        duration: duration,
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
        `/${interaction.commandName} - ${targetUser.username} was muted on ${context} | ${fromMillis(duration)} | ${reason}`,
        {
          user: `${interaction.user.username} (${interaction.user.id})`,
          guild: `${interaction.guild?.name ?? "DM"}${interaction.guildId ? ` (${interaction.guildId})` : ""}`,
        },
      );
    } catch (error) {
      logger.error("Error in mute command:", error);
      await interaction.followUp(GENERIC_ISSUE());
    }
  },
};
