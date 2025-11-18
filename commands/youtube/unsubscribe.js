const { SlashCommandBuilder } = require("discord.js");
const { colors } = require("../../config.json");
const { youtubeCallbackUrl } = require("../../secrets.json");
const { GENERIC_ISSUE } = require("../../utils/errors");
const { MessageFlags, EmbedBuilder } = require("discord.js");
const { subscribe } = require("../../utils/youtube");
const { Subscription } = require("../../models");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("yt-unsubscribe")
    .setDescription("Unsubscribe to YouTube uploads for a channel")
    .addStringOption((option) =>
      option
        .setName("channelid")
        .setDescription("YouTube channel ID to unsubscribe from")
        .setRequired(true)
    ),
  async execute(interaction) {
    const channelId = interaction.options.getString("channelid");
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    try {
      subscribe("unsubscribe", channelId);
      await Subscription.destroy({ where: { channelId } });

      const reply = new EmbedBuilder()
        .setColor(parseInt(colors.success))
        .setDescription(
          `<:succeed:1420296192302121001> ***Unsubscribed from ${channelId}***`
        );
      await interaction.followUp({ embeds: [reply] });
    } catch (err) {
      console.error(err.response?.data || err.message);
      await interaction.followUp(GENERIC_ISSUE());
    }
  },
};
