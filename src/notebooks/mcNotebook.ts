import { Client, escapeMarkdown, Message, TextChannel } from "discord.js";
import config from "../config.js";
import db from "../models/index.js";

const { Case } = db;

function getBase(content: string) {
  const lines = content.split("\n");
  if (lines.length < 4) return content;

  // The first three lines should be preserved
  const firstThreeLines = lines.slice(0, 3).join("\n");
  // The rest make up the action and reason
  const fourthLine = lines.slice(3).join("\n");

  const parts = [];
  let remaining = fourthLine;
  let index;

  // Extract first segment (action)
  index = remaining.indexOf(" - ");
  if (index === -1) return content;
  parts.push(remaining.slice(0, index));
  remaining = remaining.slice(index + 3);

  // Try for a second segment (for length)
  index = remaining.indexOf(" - ");
  if (index !== -1) {
    const maybeLength = remaining.slice(0, index);
    const rest = remaining.slice(index + 3);
    // Detect if that 2nd part looks like a duration (1 hour, 3 days, etc.)
    if (
      /^\s*\d+\s*(day|days|hour|hours|minute|minutes|second|seconds)\s*$/i.test(
        maybeLength.trim(),
      )
    ) {
      parts.push(maybeLength);
    }
  }

  // Combine back the first three lines, and the parsed parts of the fourth line.
  return firstThreeLines + "\n" + parts.join(" - ") + " - ";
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
  accountType: string,
  mcName: string,
  mcId: string,
  action: string,
  length: string | null = null,
  reason: string,
) {
  const notebook = client.channels.cache.get(
    config.mcNotebookChannelId,
  ) as TextChannel;

  const content = `**<@${moderator}>:**\nDiscord - ${escapeMarkdown(username)} - ${id}\n${accountType} - ${escapeMarkdown(mcName)} - ${mcId}\n${action}${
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
