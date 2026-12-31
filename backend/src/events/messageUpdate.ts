import {
  Events,
  EmbedBuilder,
  Message,
  PartialMessage,
  escapeMarkdown,
} from "discord.js";
import config from "../config.js";
import { recordMessageEdit } from "../services/activityStats.js";

export default {
  name: Events.MessageUpdate,
  async execute(
    oldMessage: Message | PartialMessage,
    newMessage: Message | PartialMessage,
  ) {
    if (config.ignoredChannels.includes(newMessage.channelId)) {
      return;
    }

    //Check that we are paying attention to the right server and ignore bots
    if (newMessage.guildId != config.guildId || newMessage.author?.bot) {
      return;
    }

    // Require editedTimestamp, and recency on partials so pinning old edited messages isn't counted
    const isRealEdit =
      newMessage.editedTimestamp !== null &&
      (oldMessage.partial
        ? Math.abs(Date.now() - newMessage.editedTimestamp) < 60000
        : oldMessage.editedTimestamp !== newMessage.editedTimestamp ||
          oldMessage.content !== newMessage.content);

    if (isRealEdit) {
      recordMessageEdit();
    }

    // Check that the message was actually edited
    if (oldMessage.content == newMessage.content) {
      return;
    }

    if (newMessage.partial) {
      await newMessage.fetch();
    }
    if (oldMessage.partial) {
      // Can't display old content if it wasn't cached
      return;
    }

    const client = newMessage.client;
    const author = newMessage.member;

    if (!author) return;

    const log = new EmbedBuilder()
      .setColor(parseInt(config.colors.primary))
      .setAuthor({
        name: escapeMarkdown(author.user.username),
        iconURL: author.avatarURL() ?? author.user.avatarURL() ?? undefined,
      })
      .setDescription(
        `**Message sent by <@${author.id}> edited in** <#${newMessage.channelId}> [Jump to message](${newMessage.url})`,
      )
      .addFields(
        { name: "Before", value: oldMessage.content || "`Unknown`" },
        { name: "After", value: newMessage.content || "`Unknown`" },
      );

    const channel = client.channels.cache.get(config.logChannelId);
    if (channel && channel.isSendable()) await channel.send({ embeds: [log] });
  },
};
