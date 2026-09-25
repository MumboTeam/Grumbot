import {
  Client,
  escapeMarkdown,
  Message,
  TextChannel,
  ThreadChannel,
} from "discord.js";
import config from "../config.js";
import db from "../models/index.js";

const { Case } = db;

function getBase(content: string) {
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

export async function editReason(message: Message) {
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
  replied.edit({
    content: getBase(replied.content) + reason,
    allowedMentions: { parse: [] },
  });
}

export default async function logNotebook(
  client: Client,
  moderator: string,
  username: string,
  id: string,
  action: string,
  reason: string,
  length: string | null = null,
) {
  let notebook: TextChannel | ThreadChannel;

  if (moderator === config.honeypotBotId) {
    notebook = client.channels.cache.get(
      config.honeypotThreadId,
    ) as ThreadChannel;
  } else {
    notebook = client.channels.cache.get(
      config.notebookChannelId,
    ) as TextChannel;
  }
  const content = `**<@${moderator}>:** ${escapeMarkdown(username)} - ${id} - ${action}${
    length ? ` - ${length}` : ""
  } - ${reason}`;

  const message = await notebook
    .send({
      content: content,
      allowedMentions: { parse: [] },
    })
    .then((message) => {
      return message;
    });

  return message;
}
