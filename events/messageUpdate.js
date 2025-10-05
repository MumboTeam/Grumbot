const { Events, EmbedBuilder } = require("discord.js");
const { colors, logChannelId, guildId, ignoredChannels } = require("../config.json");

module.exports = {
  name: Events.MessageUpdate,
  async execute(oldMessage, newMessage) {
    //Check that we are paying attention to the right server and ignore bots
    if (newMessage.guildId != guildId || newMessage.author.bot) {
      return;
    }

    // Check that the message was actually edited
    if (oldMessage.content == newMessage.content) {
      return;
    }

    if (ignoredChannels.includes(newMessage.channelId)) {
      return;
    }

    const client = newMessage.client;
    const author = newMessage.member;

    const log = new EmbedBuilder()
      .setColor(parseInt(colors.primary))
      .setAuthor({
        name: author.user.username,
        iconURL: author.avatarURL() ?? author.user.avatarURL(),
      })
      .setDescription(
        `**Message sent by <@${author.id}> edited in** <#${newMessage.channelId}> [Jump to message](${newMessage.url})`
      )
      .addFields(
        { name: "Before", value: oldMessage.content },
        { name: "After", value: newMessage.content }
      );

    client.channels.cache.get(logChannelId).send({ embeds: [log] });
  },
};
