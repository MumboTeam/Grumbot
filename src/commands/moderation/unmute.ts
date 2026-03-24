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
import { GENERIC_ISSUE, CUSTOM_ISSUE } from "../../templates/errors.js";
import { publishInfraction } from "../../services/redisPublisher.js";
import { cancelMuteTimer } from "../../services/muteScheduler.js";
import { logger } from "../../utils/logger.js";

const { Case, Member } = db;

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
    .addStringOption((option) =>
      option
        .setName("type")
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
    const type = interaction.options.getString("type") || "discord";

    try {
      const requiredPerms =
        type === "spooncraft"
          ? ["spooncraft"]
          : type === "events"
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

      const context =
        type === "spooncraft"
          ? "Spooncraft"
          : type === "events"
            ? "Events"
            : "Discord";

      const [targetMember] = await Member.findOrCreate({
        where: { id: targetUser.id, username: targetUser.username },
      });
      await Member.findOrCreate({
        where: {
          id: interaction.user.id,
          username: interaction.user.username,
        },
      });

      const targetMcAccount = targetMember.getPrimaryMinecraftAccount();

      if (type === "spooncraft" && !targetMember.spooncraft) {
        logger.warn(
          `/${interaction.commandName} - Target user is not a part of spooncraft`,
          {
            user: `${interaction.user.username} (${interaction.user.id})`,
            guild: `${interaction.guild?.name ?? "DM"}${interaction.guildId ? ` (${interaction.guildId})` : ""}`,
          },
        );
        return await interaction.followUp(
          CUSTOM_ISSUE(
            "You can only unmute members that are already a part of spooncraft",
          ),
        );
      }

      if (
        type === "spooncraft" &&
        (!targetMcAccount.mcId || !targetMcAccount.accountType)
      ) {
        logger.warn(
          `/${interaction.commandName} - Target user does not have a Minecraft account linked`,
          {
            user: `${interaction.user.username} (${interaction.user.id})`,
            guild: `${interaction.guild?.name ?? "DM"}${interaction.guildId ? ` (${interaction.guildId})` : ""}`,
          },
        );
        return await interaction.followUp(
          CUSTOM_ISSUE(
            "The target user does not have a Minecraft account linked",
          ),
        );
      }

      await Case.create({
        memberId: targetUser.id,
        moderatorId: interaction.user.id,
        action: "Unmute",
        reason: reason,
        context: context,
      });

      if (type === "spooncraft" || type === "events") {
        cancelMuteTimer(targetUser.id, context);

        await publishInfraction(`${type}:infractions`, {
          targetUuid: targetMcAccount.mcId!,
          targetName: targetMcAccount.mcName || "Unknown",
          moderatorName: interaction.user.username,
          action: "unmute",
          reason: reason,
          timestamp: Date.now(),
        });
        const roleId =
          type === "spooncraft"
            ? config.minecraft.spooncraftMutedRoleId
            : config.minecraft.eventsMutedRoleId;
        await result.targetMember?.roles.remove(roleId);
      } else {
        await result.targetMember?.timeout(null, reason);
      }

      const reply = new EmbedBuilder()
        .setColor(parseInt(config.colors.success))
        .setDescription(
          `<:succeed:1420296192302121001> ***${targetUser.username} was unmuted${context !== "Discord" ? ` (${context})` : ""}*** | ${reason}`,
        );

      if (interaction.channel?.isSendable()) {
        await interaction.channel.send({ embeds: [reply] });
      }
      await interaction.followUp(`Success`);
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
