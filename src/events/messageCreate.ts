import { Events, Message } from "discord.js";
import config from "../config.js";
import db from "../models/index.js";
import * as xp from "../xp/index.js";

import * as AccountLink from "../services/accountLink.js";
import { editReason as editDcReason } from "../notebooks/dcNotebook.js";
import { editReason as editMcReason } from "../notebooks/mcNotebook.js";
import { editReason as editEventsReason } from "../notebooks/eventsNotebook.js";
import { logger } from "../utils/logger.js";

const { MessageStats } = db;

export default {
  name: Events.MessageCreate,
  async execute(message: Message) {
    if (message.author.bot) return;

    if (!message.inGuild()) {
      AccountLink.handleLinkMessage(message).catch(logger.error);
      return;
    }

    if (message.channelId == config.notebookChannelId) {
      editDcReason(message).catch(logger.error);
      return;
    }

    if (message.channelId == config.mcNotebookChannelId) {
      editMcReason(message).catch(logger.error);
      return;
    }

    if (message.channelId == config.eventsNotebookChannelId) {
      editEventsReason(message).catch(logger.error);
      return;
    }

    if (message.guildId == config.guildId) {
      xp.onMessage(message).catch(logger.error);

      // Track message count
      const currentHour = new Date();
      currentHour.setUTCMinutes(0, 0, 0);
      (async () => {
        const [row, created] = await MessageStats.findOrCreate({
          where: { memberId: message.author.id, hour: currentHour },
          defaults: {
            memberId: message.author.id,
            hour: currentHour,
            count: 1,
          },
        });
        if (!created) await row.increment("count");
      })().catch(logger.error);
    }
  },
};
