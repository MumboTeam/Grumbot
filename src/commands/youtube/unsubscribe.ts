import {
  SlashCommandBuilder,
  MessageFlags,
  EmbedBuilder,
  ChatInputCommandInteraction,
  PermissionFlagsBits,
  InteractionContextType,
} from "discord.js";
import config from "../../config.js";
import { GENERIC_ISSUE } from "../../templates/errors.js";
import { subscribe } from "../../services/youtube.js";
import db from "../../models/index.js";
import { validatePermissions } from "../../services/accessControl.js";
import { logger } from "../../utils/logger.js";

const { Subscription } = db;

export default {
  deployOptions: { staff: true, main: true },
  data: new SlashCommandBuilder()
    .setName("yt-unsubscribe")
    .setDescription("Unsubscribe to YouTube uploads for a channel")
    .addStringOption((option) =>
      option
        .setName("channelid")
        .setDescription("YouTube channel ID to unsubscribe from")
        .setRequired(true),
    )
    .setContexts(InteractionContextType.Guild)
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

  async execute(interaction: ChatInputCommandInteraction) {
    const channelId = interaction.options.getString("channelid", true);
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    const result = await validatePermissions(
      interaction,
      ["admin"],
      "unsubscribe from a youtube channel",
    );
    if (!result.ok) {
      return await interaction.followUp(result.reply);
    }

    try {
      await subscribe("unsubscribe", channelId);
      await Subscription.destroy({ where: { channelId } });

      const reply = new EmbedBuilder()
        .setColor(parseInt(config.colors.success))
        .setDescription(
          `<:succeed:1420296192302121001> ***Unsubscribed from ${channelId}***`,
        );
      await interaction.followUp({ embeds: [reply] });
    } catch (error) {
      logger.error(`/${interaction.commandName} - Error:`, { error });
      await interaction.followUp(GENERIC_ISSUE());
    }
  },
};
