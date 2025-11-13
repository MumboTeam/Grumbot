const { SlashCommandBuilder } = require("discord.js");
const { colors } = require("../../config.json");
const { youtubeCallbackUrl } = require("../../secrets.json");
const { GENERIC_ISSUE } = require("../../utils/errors");
const { MessageFlags, EmbedBuilder } = require("discord.js");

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
      const params = new URLSearchParams({
        "hub.mode": "unsubscribe",
        "hub.topic": `https://www.youtube.com/xml/feeds/videos.xml?channel_id=${channelId}`,
        "hub.callback": youtubeCallbackUrl,
        "hub.verify": "async",
      });

      const response = await fetch(
        "https://pubsubhubbub.appspot.com/subscribe",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/x-www-form-urlencoded",
          },
          body: params.toString(),
        }
      );

      if (!response.ok) {
        const text = await response.text();
        throw new Error(`Unsubscribe failed: ${response.status} ${text}`);
      }

      console.log(`Unsubscribed from channel ${channelId}`);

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
