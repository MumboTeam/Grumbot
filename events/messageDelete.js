const { Events, EmbedBuilder } = require("discord.js");
const { colors, logChannelId, guildId, ignoredChannels } = require("../config.json");

module.exports = {
  name: Events.MessageDelete,
  async execute(message) {
    //Check that we are paying attention to the right server
    if (message.guildId != guildId) {
      return;
    }

    if (ignoredChannels.includes(message.channelId)) {
      return;
    }

    const client = message.client;
    const author = message.member;

    const log = new EmbedBuilder()
      .setColor(parseInt(colors.alert))
      .setAuthor({
        name: author.user.username,
        iconURL: author.avatarURL() ?? author.user.avatarURL(),
      })
      .setDescription(
        `**Message sent by <@${author.id}> deleted in** <#${message.channelId}>\n${message.content}`
      );

    client.channels.cache.get(logChannelId).send({ embeds: [log] });
  },
};
