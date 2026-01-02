import { Events, EmbedBuilder, Message, PartialMessage, TextChannel } from "discord.js";
import config from "../config/index.js";

export default {
  name: Events.MessageDelete,
  async execute(message: Message | PartialMessage) {
    if (config.ignoredChannels.includes(message.channelId)) {
      return;
    }

    //Check that we are paying attention to the right server
    if (message.guildId != config.guildId) {
      return;
    }
    
    // Partial messages might not have content or author
    if (message.partial) {
        // Can't log what we don't know
        return;
    }

    const client = message.client;
    const author = message.member;
    
    if (!author) return;

    const log = new EmbedBuilder()
      .setColor(parseInt(config.colors.alert))
      .setAuthor({
        name: author.user.username,
        iconURL: author.avatarURL() ?? author.user.avatarURL() ?? undefined,
      })
      .setDescription(
        `**Message sent by <@${author.id}> deleted in** <#${message.channelId}>\n${message.content}`
      );

    const channel = client.channels.cache.get(config.logChannelId);
    if (channel && channel.isSendable())
        await channel.send({ embeds: [log] });
  },
};
