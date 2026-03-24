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
import { validatePermissions } from "../../services/accessControl.js";
import db from "../../models/index.js";
import { logger } from "../../utils/logger.js";

const { Subscription } = db;

export default {
  deployOptions: { staff: true, main: true },
  data: new SlashCommandBuilder()
    .setName("yt-subscribe")
    .setDescription("Subscribe to YouTube uploads for a channel")
    .addStringOption((option) =>
      option
        .setName("channelid")
        .setDescription("YouTube channel ID to subscribe to")
        .setRequired(true),
    )
    .addStringOption((option) =>
      option.setName("name").setDescription("Channel name").setRequired(false),
    )
    .setContexts(InteractionContextType.Guild)
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

  async execute(interaction: ChatInputCommandInteraction) {
    const channelId = interaction.options.getString("channelid", true);
    const channelName = interaction.options.getString("name");
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    const result = await validatePermissions(
      interaction,
      ["admin"],
      "subscribe to a youtube channel",
    );
    if (!result.ok) {
      return await interaction.followUp(result.reply);
    }

    try {
      await subscribe("subscribe", channelId);

      if (channelName) {
        const sub = await Subscription.findByPk(channelId);
        if (sub) {
          sub.channelName = channelName;
          await sub.save();
        } else {
          await Subscription.create({
            channelId,
            channelName,
            expiresAt: new Date(0),
          });
        }
      }

      const reply = new EmbedBuilder()
        .setColor(parseInt(config.colors.success))
        .setDescription(
          `<:succeed:1420296192302121001> ***Subscribed to ${channelId}***`,
        );
      await interaction.followUp({ embeds: [reply] });
    } catch (error) {
      logger.error(`/${interaction.commandName} - Error:`, { error });
      await interaction.followUp(GENERIC_ISSUE());
    }
  },
};
