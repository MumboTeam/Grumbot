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
import logDcNotebook from "../../notebooks/dcNotebook.js";
import logMcNotebook from "../../notebooks/mcNotebook.js";
import logEventsNotebook from "../../notebooks/eventsNotebook.js";
import { GENERIC_ISSUE, CUSTOM_ISSUE } from "../../templates/errors.js";
import { publishInfraction } from "../../services/redisPublisher.js";
import { fromMillis, toMillis } from "../../utils/time.js";
import { scheduleBanTimer } from "../../services/banScheduler.js";
import { logger } from "../../utils/logger.js";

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
    .addStringOption((option) =>
      option
        .setName("type")
        .setDescription("Where to log the ban (default: Discord)")
        .addChoices(
          { name: "Discord", value: "discord" },
          { name: "Spooncraft", value: "spooncraft" },
          { name: "Events", value: "events" },
        )
        .setRequired(false),
    )
    .addStringOption((option) =>
      option
        .setName("duration")
        .setDescription("The duration of the ban (Spooncraft/Events only)")
        .setRequired(false),
    )
    .setContexts(InteractionContextType.Guild)
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers),

  async execute(interaction: ChatInputCommandInteraction) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const targetUser = interaction.options.getUser("user", true);
    const reason = interaction.options.getString("reason", true);
    const type = interaction.options.getString("type") || "discord";
    const durationStr = interaction.options.getString("duration");
    const duration = durationStr ? toMillis(durationStr) : null;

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
        "ban",
        targetUser,
      );
      if (!result.ok) {
        return await interaction.followUp(result.reply);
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
          `/${interaction.commandName} - ${targetUser.username} is not a part of spooncraft yet`,
          {
            user: `${interaction.user.username} (${interaction.user.id})`,
            guild: `${interaction.guild?.name ?? "DM"}${interaction.guildId ? ` (${interaction.guildId})` : ""}`,
          },
        );
        return await interaction.followUp(
          CUSTOM_ISSUE(
            "You can only ban members that are already a part of spooncraft",
          ),
        );
      }

      if (
        type === "spooncraft" &&
        (!targetMcAccount.mcId || !targetMcAccount.accountType)
      ) {
        logger.warn(
          `/${interaction.commandName} - ${targetUser.username} doesn't have a linked minecraft account`,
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
            "Ban",
            duration ? fromMillis(duration) : null,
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
            "Ban",
            duration ? fromMillis(duration) : null,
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
            "Ban",
            reason,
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
        action: "Ban",
        length:
          (type === "spooncraft" || type === "events") && durationStr
            ? (toMillis(durationStr) ?? undefined)
            : undefined,
        reason: reason,
        notebookMsgId: notebookMsg.id,
        context: context,
      });

      if (type === "spooncraft" || type === "events") {
        await publishInfraction(`${type}:infractions`, {
          targetUuid: targetMcAccount.mcId!,
          targetName: targetMcAccount.mcName || "Unknown",
          moderatorName: interaction.user.username,
          action: "ban",
          reason: reason,
          duration: duration ?? undefined,
          timestamp: Date.now(),
        });
      }

      // Build the responses
      const reply = new EmbedBuilder()
        .setColor(parseInt(config.colors.success))
        .setDescription(
          `<:succeed:1420296192302121001> ***${targetUser.username} was banned${context !== "Discord" ? ` (${context})` : ""}*** | ${reason}`,
        );

      const dm = new EmbedBuilder()
        .setColor(parseInt(config.colors.alert))
        .setDescription(
          `***You were banned from ${interaction.guild!.name}${context !== "Discord" ? ` (${context})` : ""}*** | ${reason}`,
        );

      // DM the user (if possible)
      try {
        await interaction.client.users.send(targetUser.id, { embeds: [dm] });
      } catch (error) {
        logger.error("Error DMing user: ", error);
      }

      if (type === "spooncraft" || type === "events") {
        if (type === "spooncraft") {
          if (!durationStr) {
            await result.targetMember?.roles.remove(
              config.minecraft.SpooncraftPlayerRole,
            );
          }
        } else {
          // type === "events"
          await result.targetMember?.roles.add(
            config.minecraft.eventsBannedRoleId,
          );

          if (durationStr) {
            scheduleBanTimer(createdCase);
          }
        }
      } else {
        await interaction.guild!.members.ban(targetUser.id, { reason: reason });
      }

      if (interaction.channel?.isSendable()) {
        await interaction.channel.send({ embeds: [reply] });
      }

      await interaction.followUp(`Success`);
      logger.info(
        `/${interaction.commandName} - ${targetUser.username} was banned from ${context}${durationStr && type !== "discord" ? ` for ${durationStr}` : ""} | ${reason}`,
        {
          user: `${interaction.user.username} (${interaction.user.id})`,
          guild: `${interaction.guild?.name ?? "DM"}${interaction.guildId ? ` (${interaction.guildId})` : ""}`,
        },
      );
    } catch (error) {
      logger.error("Error in ban command:", error);
      await interaction.followUp(GENERIC_ISSUE());
    }
  },
};
