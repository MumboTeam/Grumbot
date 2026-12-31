import {
  Events,
  EmbedBuilder,
  Message,
  PartialMessage,
  escapeMarkdown,
} from "discord.js";
import config from "../config.js";
import { recordMessageDelete } from "../services/activityStats.js";
import { logger } from "../utils/logger.js";

export default {
  name: Events.MessageDelete,
  async execute(message: Message | PartialMessage) {
    logger.debug(`Message deleted: ${message.id}`, {
      user: `${message.author?.username} (${message.author?.id})`,
      guild: `${message.guild?.name ?? "DM"}${message.guildId ? ` (${message.guildId})` : ""}`,
      channel: message.channelId,
    });

    if (
      message.channelId === config.notebookChannelId ||
      message.channelId === config.mcNotebookChannelId ||
      message.channelId === config.eventsNotebookChannelId
    ) {
      const db = (await import("../models/index.js")).default;
      const { Case } = db;

      const caseInfo = await Case.findOne({
        where: { notebookMsgId: message.id },
      });

      if (caseInfo) {
        const log = new EmbedBuilder()
          .setColor(parseInt(config.colors.alert))
          .setTitle("Modlog Deleted")
          .setDescription(
            `**Case ${caseInfo.id} was deleted**\nThe case has been removed from the database.`,
          )
          .addFields([
            {
              name: "Member",
              value: `<@${caseInfo.memberId}>`,
            },
            {
              name: caseInfo.action,
              value: caseInfo.reason ?? "No reason provided",
            },
          ]);

        const channel = message.client.channels.cache.get(config.logChannelId);
        if (channel && channel.isSendable())
          await channel.send({ embeds: [log] });

        await caseInfo.destroy();
      }

      return;
    }

    if (config.ignoredChannels.includes(message.channelId)) {
      return;
    }

    //Check that we are paying attention to the right server
    if (message.guildId != config.guildId) {
      return;
    }

    if (message.author?.bot !== true) {
      recordMessageDelete();
    }

    if (message.partial) {
      // Can't log what we don't know
      return;
    }

    const client = message.client;
    const author = message.member;

    if (!author) return;

    let description = `**Message sent by <@${author.id}> deleted in** <#${message.channelId}>\n${message.content}`;

    const log = new EmbedBuilder()
      .setColor(parseInt(config.colors.alert))
      .setAuthor({
        name: escapeMarkdown(author.user.username),
        iconURL: author.avatarURL() ?? author.user.avatarURL() ?? undefined,
      });

    const embeds: EmbedBuilder[] = [log];

    if (message.attachments.size > 0) {
      const images = Array.from(
        message.attachments
          .filter((a) => a.contentType?.startsWith("image/"))
          .values(),
      );

      if (images.length > 0) {
        log.setImage(images[0].proxyURL);

        for (let i = 1; i < images.length && i < 10; i++) {
          embeds.push(
            new EmbedBuilder()
              .setColor(parseInt(config.colors.alert))
              .setImage(images[i].proxyURL),
          );
        }
      }

      const attachmentUrls = message.attachments
        .map((a) => a.proxyURL)
        .join("\n");
      description += `\n\n**Attachments:**\n${attachmentUrls}`;
    }

    log.setDescription(description);

    const channel = client.channels.cache.get(config.logChannelId);
    if (channel && channel.isSendable()) await channel.send({ embeds });
  },
};
