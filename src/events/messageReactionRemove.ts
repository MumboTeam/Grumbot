import {
  Events,
  MessageReaction,
  PartialMessageReaction,
  User,
  PartialUser,
} from "discord.js";
import { Op } from "sequelize";
import config from "../config.js";
import db from "../models/index.js";
import { logger } from "../utils/logger.js";

const { BuildShare } = db;

export default {
  name: Events.MessageReactionRemove,
  async execute(
    reaction: MessageReaction | PartialMessageReaction,
    user: User | PartialUser,
  ) {
    // Ignore bot's reaction
    if (user.bot) return;

    // Only care about the build-share channel
    if (reaction.message.channelId !== config.buildShareChannelId) return;

    // Only count the voting emoji, id for custom emoji, name for unicode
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
      // Don't go below 0, even if we get out of sync
      await BuildShare.decrement("reactions", {
        by: 1,
        where: { messageId: reaction.message.id, reactions: { [Op.gt]: 0 } },
      });
    } catch (err) {
      logger.error("[buildShare] Failed to decrement reactions:", err);
    }
  },
};
