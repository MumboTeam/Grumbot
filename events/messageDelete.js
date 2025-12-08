const { Events, EmbedBuilder } = require("discord.js");
const config = require("../config");

module.exports = {
  name: Events.MessageDelete,
  async execute(message) {
    if (config.ignoredChannels.includes(message.channelId)) {
      return;
    }

    //Check that we are paying attention to the right server
    if (message.guildId != config.guildId) {
      return;
    }

    const client = message.client;
    const author = message.member;

    const log = new EmbedBuilder()
      .setColor(parseInt(config.colors.alert))
      .setAuthor({
        name: author.user.username,
        iconURL: author.avatarURL() ?? author.user.avatarURL(),
      })
      .setDescription(
        `**Message sent by <@${author.id}> deleted in** <#${message.channelId}>\n${message.content}`
      );

    client.channels.cache.get(config.logChannelId).send({ embeds: [log] });
  },
};
