const { Events, EmbedBuilder } = require("discord.js");
const { COLORS, IDS } = require("../utils/constants");

module.exports = {
  name: Events.MessageDelete,
  async execute(message) {
    //Check that we are paying attention to the right server
    if (message.guildId != IDS.MAIN_GUILD) {
      return;
    }

    const client = message.client;
    const author = message.member;

    const log = new EmbedBuilder()
      .setColor(COLORS.ALERT)
      .setAuthor({
        name: author.user.username,
        iconURL: author.avatarURL() ?? author.user.avatarURL(),
      })
      .setDescription(
        `**Message sent by <@${author.id}> deleted in** <#${message.channelId}>\n${message.content}`
      );

    client.channels.cache.get(IDS.LOG_CHANNEL).send({ embeds: [log] });
  },
};
