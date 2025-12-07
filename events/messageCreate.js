const { Events } = require("discord.js");
const { notebookChannelId } = require("../config.json");
const Case = require("../models/case");

function getBase(content) {
  // split only the first 3 or 4 occurrences of " - " - this is really really messy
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
        maybeLength.trim()
      )
    ) {
      parts.push(maybeLength);
      remaining = rest;
    }
  }

  // Everything left in "remaining" is the reason.
  return parts.join(" - ") + " - ";
}

module.exports = {
  name: Events.MessageCreate,
  async execute(message) {
    if (message.channelId != notebookChannelId) return;
    if (message.author.bot) return;

    const reason = message.content;
    await message.delete();

    if (message.reference) {
      const replied = await message.channel.messages.fetch(
        message.reference.messageId
      );

      if (replied.author.id == message.client.user.id) {
        const caseInfo = await Case.findOne({
          where: { notebookMsgId: replied.id },
        });

        await caseInfo.update({ reason: reason });
        replied.edit(getBase(replied.content) + reason);
      }
    } else {
      const notebook = message.client.channels.cache.get(notebookChannelId);
      const lastBotMessage = await notebook.messages
        .fetch({ limit: 1 })
        .then((messages) => {
          return messages.first();
        });

      if (lastBotMessage) {
        const caseInfo = await Case.findOne({
          where: { notebookMsgId: lastBotMessage.id },
        });

        await caseInfo.update({ reason: reason });
        await lastBotMessage.edit(getBase(lastBotMessage.content) + reason);
      }
    }
  },
};
