import {
  SlashCommandBuilder,
  MessageFlags,
  EmbedBuilder,
  ChatInputCommandInteraction,
} from "discord.js";
import config from "../../config/index.js";
import { GENERIC_ISSUE } from "../../utils/errors.js";
import { subscribe } from "../../utils/youtube.js";
import db from "../../models/index.js";

const { Subscription } = db;

export default {
  data: new SlashCommandBuilder()
    .setName("yt-unsubscribe")
    .setDescription("Unsubscribe to YouTube uploads for a channel")
    .addStringOption((option) =>
      option
        .setName("channelid")
        .setDescription("YouTube channel ID to unsubscribe from")
        .setRequired(true)
    ),
  async execute(interaction: ChatInputCommandInteraction) {
    const channelId = interaction.options.getString("channelid", true);
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    try {
      await subscribe("unsubscribe", channelId);
      await Subscription.destroy({ where: { channelId } });

      const reply = new EmbedBuilder()
        .setColor(parseInt(config.colors.success))
        .setDescription(
          `<:succeed:1420296192302121001> ***Unsubscribed from ${channelId}***`
        );
      await interaction.followUp({ embeds: [reply] });
    } catch (err) {
      const error = err as any;
      console.error(error.response?.data || error.message);
      await interaction.followUp(GENERIC_ISSUE());
    }
  },
};
