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
import { logger } from "../../utils/logger.js";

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
    .addStringOption((option) =>
      option
        .setName("type")
        .setDescription("Where to log the verbal (default: Discord)")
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
        "verbal",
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
            "You can only log verbals for members that are already a part of spooncraft",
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
            "Verbal",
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
            "Verbal",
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
            "Verbal",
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
        action: "Verbal",
        reason: reason,
        notebookMsgId: notebookMsg.id,
        context: context,
      });

      const reply = new EmbedBuilder()
        .setColor(parseInt(config.colors.success))
        .setDescription(
          `<:succeed:1420296192302121001> ***Verbal for ${targetUser.username} logged*** | ${reason}`,
        );

      await interaction.followUp({ embeds: [reply], ephemeral: true });
      logger.info(
        `/${interaction.commandName} - ${targetUser.username} was verbaled on ${context} | ${reason}`,
        {
          user: `${interaction.user.username} (${interaction.user.id})`,
          guild: `${interaction.guild?.name ?? "DM"}${interaction.guildId ? ` (${interaction.guildId})` : ""}`,
        },
      );
    } catch (error) {
      logger.error("Error in verbal command:", error);
      await interaction.followUp(GENERIC_ISSUE());
    }
  },
};
