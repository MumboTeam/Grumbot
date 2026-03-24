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
import logDcNotebook from "../../notebooks/dcNotebook.js";
import logMcNotebook from "../../notebooks/mcNotebook.js";
import logEventsNotebook from "../../notebooks/eventsNotebook.js";
import {
  INVALID_DURRATION,
  GENERIC_ISSUE,
  CUSTOM_ISSUE,
} from "../../templates/errors.js";
import { publishInfraction } from "../../services/redisPublisher.js";
import { scheduleMuteTimer } from "../../services/muteScheduler.js";
import { logger } from "../../utils/logger.js";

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
    .addStringOption((option) =>
      option
        .setName("type")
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
            "You can only mute members that are already a part of spooncraft",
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

      let notebookMsg;
      switch (type) {
        case "spooncraft": {
          notebookMsg = await logMcNotebook(
            interaction.client,
            interaction.user.id,
            targetUser.username,
            targetUser.id,
            targetMcAccount.accountType!,
            targetMcAccount.mcName || "Unknown",
            targetMcAccount.mcId!,
            "Mute",
            fromMillis(duration),
            reason,
          );
          break;
        }
        case "events": {
          const { accountType, mcName, mcId } =
            targetMember.getPrimaryMinecraftAccount();

          notebookMsg = await logEventsNotebook(
            interaction.client,
            interaction.user.id,
            targetUser.username,
            targetUser.id,
            accountType,
            mcName,
            mcId,
            "Mute",
            fromMillis(duration),
            reason,
          );
          break;
        }
        default: {
          notebookMsg = await logDcNotebook(
            interaction.client,
            interaction.user.id,
            targetUser.username,
            targetUser.id,
            "Mute",
            reason,
            fromMillis(duration),
          );
          break;
        }
      }

      const context =
        type === "spooncraft"
          ? "Spooncraft"
          : type === "events"
            ? "Events"
            : "Discord";

      const createdCase = await Case.create({
        memberId: targetUser.id,
        moderatorId: interaction.user.id,
        action: "Mute",
        length: duration,
        reason: reason,
        notebookMsgId: notebookMsg.id,
        context: context,
      });

      if (type === "spooncraft" || type === "events") {
        scheduleMuteTimer(createdCase);

        await publishInfraction(`${type}:infractions`, {
          targetUuid: targetMcAccount.mcId!,
          targetName: targetMcAccount.mcName || "Unknown",
          moderatorName: interaction.user.username,
          action: "mute",
          reason: reason,
          duration: duration,
          timestamp: Date.now(),
        });
      }

      // Build the responses
      const reply = new EmbedBuilder()
        .setColor(parseInt(config.colors.success))
        .setDescription(
          `<:succeed:1420296192302121001> ***${
            targetUser.username
          } was muted ${context !== "Discord" ? ` (${context})` : ""}*** | ${reason ?? "No reason provided"}`,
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
        logger.error("Error DMing user:", error);
      }

      // Mute them
      if (type === "spooncraft" || type === "events") {
        const roleId =
          type === "spooncraft"
            ? config.minecraft.spooncraftMutedRoleId
            : config.minecraft.eventsMutedRoleId;
        await result.targetMember?.roles.add(roleId);
      } else {
        await result.targetMember?.timeout(duration, reason);
      }

      // Send the feedback
      if (interaction.channel?.isSendable()) {
        await interaction.channel.send({ embeds: [reply] });
      }
      await interaction.followUp(`Success`);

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
