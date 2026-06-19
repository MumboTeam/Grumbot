import {
  Events,
  MessageReaction,
  PartialMessageReaction,
  User,
  PartialUser,
} from "discord.js";
import config from "../config.js";
import db from "../models/index.js";
import { logger } from "../utils/logger.js";

const { BuildShare } = db;

export default {
  name: Events.MessageReactionAdd,
  async execute(
    reaction: MessageReaction | PartialMessageReaction,
    user: User | PartialUser,
  ) {
    // Ignore bot's own seed reaction
    if (user.bot) return;

    // Only care about the build-share channel
    if (reaction.message.channelId !== config.buildShareChannelId) return;

    // Only count the designated voting emoji
    // custom emoji: id, unicode: name
    const emojiKey = reaction.emoji.id ?? reaction.emoji.name;
    if (emojiKey !== config.buildShareEmoji) return;

    // Fetch partial
    if (reaction.partial) {
      try {
        await reaction.fetch();
      } catch (err) {
        logger.error("[buildShare] Failed to fetch partial reaction:", err);
        return;
      }
    }

    // Don't count the poster
    if (reaction.message.author?.id === user.id) return;

    try {
      await BuildShare.increment("reactions", {
        where: { messageId: reaction.message.id },
      });
    } catch (err) {
      logger.error("[buildShare] Failed to increment reactions:", err);
    }
  },
};
