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
import { cancelBanTimer } from "../../services/banScheduler.js";
import { logger } from "../../utils/logger.js";

const { Case, Member } = db;

export default {
  deployOptions: { main: true },
  data: new SlashCommandBuilder()
    .setName("unban")
    .setDescription("Unban a user")
    .addUserOption((option) =>
      option
        .setName("user")
        .setDescription("The user to unban")
        .setRequired(true),
    )
    .addStringOption((option) =>
      option
        .setName("reason")
        .setDescription("The reason for the unban")
        .setRequired(true),
    )
    .addStringOption((option) =>
      option
        .setName("type")
        .setDescription("Where to log the unban (default: Discord)")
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
        "unban",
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
          `/${interaction.commandName} - Target user is not a part of spooncraft`,
          {
            user: `${interaction.user.username} (${interaction.user.id})`,
            guild: `${interaction.guild?.name ?? "DM"}${interaction.guildId ? ` (${interaction.guildId})` : ""}`,
          },
        );
        return await interaction.followUp(
          CUSTOM_ISSUE(
            "You can only unban members that are already a part of spooncraft",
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
            "Unban",
            null,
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
            "Unban",
            null,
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
            "Unban",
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

      await Case.create({
        memberId: targetUser.id,
        moderatorId: interaction.user.id,
        action: "Unban",
        reason: reason,
        notebookMsgId: notebookMsg.id,
        context: context,
      });

      if (type === "spooncraft" || type === "events") {
        cancelBanTimer(targetUser.id, context);
      }

      // there's no need to publish an infraction to Redis for an unban

      // Build the responses
      const reply = new EmbedBuilder()
        .setColor(parseInt(config.colors.success))
        .setDescription(
          `<:succeed:1420296192302121001> ***${targetUser.username} was unbanned${context !== "Discord" ? ` (${context})` : ""}*** | ${reason}`,
        );

      const dm = new EmbedBuilder()
        .setColor(parseInt(config.colors.success))
        .setDescription(
          `***You were unbanned from ${interaction.guild!.name}${context !== "Discord" ? ` (${context})` : ""}*** | ${reason}`,
        );

      // DM the user (if possible)
      try {
        await interaction.client.users.send(targetUser.id, { embeds: [dm] });
      } catch (error) {
        logger.error("Could not DM user for unban:", error);
      }

      if (type === "spooncraft") {
        await result.targetMember?.roles.add(
          config.minecraft.SpooncraftPlayerRole,
        );
      } else if (type === "events") {
        await result.targetMember?.roles.remove(
          config.minecraft.eventsBannedRoleId,
        );
      } else {
        await interaction.guild!.members.unban(targetUser.id, reason);
      }

      if (interaction.channel?.isSendable()) {
        await interaction.channel.send({ embeds: [reply] });
      }

      await interaction.followUp(`Success`);
      logger.info(
        `/${interaction.commandName} - ${targetUser.username} was unbanned on ${context} | ${reason}`,
        {
          user: `${interaction.user.username} (${interaction.user.id})`,
          guild: `${interaction.guild?.name ?? "DM"}${interaction.guildId ? ` (${interaction.guildId})` : ""}`,
        },
      );
    } catch (error) {
      logger.error("Error in unban command:", error);
      await interaction.followUp(GENERIC_ISSUE());
    }
  },
};
