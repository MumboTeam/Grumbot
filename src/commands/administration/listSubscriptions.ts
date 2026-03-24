import {
  SlashCommandBuilder,
  EmbedBuilder,
  ChatInputCommandInteraction,
  MessageFlags,
  PermissionFlagsBits,
  InteractionContextType,
} from "discord.js";
import db from "../../models/index.js";
import config from "../../config.js";
import { validatePermissions } from "../../services/accessControl.js";
import { CUSTOM_ISSUE, GENERIC_ISSUE } from "../../templates/errors.js";
import { logger } from "../../utils/logger.js";

const { Subscription } = db;

export default {
  deployOptions: { staff: true, main: true },
  data: new SlashCommandBuilder()
    .setName("listsubscriptions")
    .setDescription("List all YouTube subscriptions")
    .setContexts(InteractionContextType.Guild)
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

  async execute(interaction: ChatInputCommandInteraction) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    const result = await validatePermissions(
      interaction,
      ["admin"],
      "list youtube subscriptions",
    );

    if (!result.ok) {
      return await interaction.followUp(result.reply);
    }

    try {
      const subscriptions = await Subscription.findAll();

      if (subscriptions.length === 0) {
        logger.warn(
          `/${interaction.commandName} - No active subscriptions found`,
          {
            user: `${interaction.user.username} (${interaction.user.id})`,
            guild: `${interaction.guild?.name ?? "DM"}${interaction.guildId ? ` (${interaction.guildId})` : ""}`,
          },
        );
        return await interaction.followUp(
          CUSTOM_ISSUE("No active subscriptions found."),
        );
      }

      const embed = new EmbedBuilder()
        .setColor(parseInt(config.colors.primary, 16))
        .setTitle("YouTube Subscriptions")
        .addFields(
          subscriptions.map((sub) => ({
            name: sub.channelName || "Unknown Name",
            value: `*\`${sub.channelId}\`*`,
          })),
        )
        .setTimestamp();

      await interaction.followUp({ embeds: [embed] });
    } catch (error) {
      logger.error(error);
      await interaction.followUp(GENERIC_ISSUE());
    }
  },
};
