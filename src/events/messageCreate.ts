import {
  Events,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ComponentType,
  Message,
} from "discord.js";
import config from "../config.js";
import db from "../models/index.js";
import * as xp from "../xp/index.js";
import { CUSTOM_ISSUE } from "../templates/errors.js";

import * as AccountLink from "../services/accountLink.js";

const { Case } = db;

function getDiscordBase(content: string) {
  // split only the first 3 or 4 occurrences of " - "
  // This is really really messy
  const parts = [];
  let remaining = content;
  let index;

  // Extract first three segments
  for (let i = 0; i < 3; i++) {
    index = remaining.indexOf(" - ");
    if (index === -1) return content;
    parts.push(remaining.slice(0, index));
    remaining = remaining.slice(index + 3);
  }

  // Try for a fourth segment (for the length)
  index = remaining.indexOf(" - ");
  if (index !== -1) {
    const maybeLength = remaining.slice(0, index);
    const rest = remaining.slice(index + 3);
    // Detect if that 4th part looks like a duration (1 hour, 3 days, etc.)
    if (
      /^\s*\d+\s*(day|days|hour|hours|minute|minutes|second|seconds)\s*$/i.test(
        maybeLength.trim(),
      )
    ) {
      parts.push(maybeLength);
      remaining = rest;
    }
  }

  // Everything left in "remaining" is the reason.
  return parts.join(" - ") + " - ";
}

async function discordNotebookMessage(message: Message) {
  if (!message.reference) return;

  const replied = await message.channel.messages.fetch(
    message.reference.messageId!,
  );
  if (replied.author.id != message.client.user.id) return;

  await message.delete();
  const reason = message.content;

  const caseInfo = await Case.findOne({
    where: { notebookMsgId: replied.id },
  });

  if (!caseInfo) return;
  await caseInfo.update({ reason: reason });
  replied.edit(getDiscordBase(replied.content) + reason);
}

export default {
  name: Events.MessageCreate,
  async execute(message: Message) {
    if (message.author.bot) return;

    if (!message.inGuild()) {
      AccountLink.handleLinkMessage(message).catch(console.error);
      return;
    }

    if (message.channelId == config.notebookChannelId) {
      discordNotebookMessage(message).catch(console.error);
      return;
    }

    if (message.guildId == config.guildId) {
      xp.onMessage(message).catch(console.error);
    }
  },
};
