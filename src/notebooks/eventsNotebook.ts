import { Client, escapeMarkdown, Message, TextChannel } from "discord.js";
import config from "../config.js";
import db from "../models/index.js";

const { Case, Member } = db;

function getBase(content: string) {
  // And this one is the jankiest of them all 🎉
  // I appologize for anybody trying to read this in the future
  const lines = content.split("\n");
  if (lines.length < 3) return content;

  let actionLineIdx = 2;
  const thirdLine = lines[2] ? lines[2].trim() : "";
  if (thirdLine.startsWith("Java -") || thirdLine.startsWith("Bedrock -")) {
    actionLineIdx = 3;
    if (lines.length < 4) return content;
  }

  const headerLines = lines.slice(0, actionLineIdx).join("\n");
  const restLines = lines.slice(actionLineIdx).join("\n");

  const parts = [];
  let remaining = restLines;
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
    if (
      /^\s*\d+\s*(day|days|hour|hours|minute|minutes|second|seconds)\s*$/i.test(
        maybeLength.trim(),
      )
    ) {
      parts.push(maybeLength);
    }
  }

  return headerLines + "\n" + parts.join(" - ") + " - ";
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
  accountType: string | null | undefined,
  mcName: string | null | undefined,
  mcId: string | null | undefined,
  action: string,
  length: string | null = null,
  reason: string,
) {
  const notebook = client.channels.cache.get(
    config.eventsNotebookChannelId,
  ) as TextChannel;

  let finalAccountType = accountType;
  let finalMcName = mcName;
  let finalMcId = mcId;

  if (!finalAccountType || !finalMcName || !finalMcId) {
    const member = await Member.findByPk(id);
    if (member) {
      if (member.javaId) {
        finalAccountType = "Java";
        finalMcName = member.javaUsername || "Unknown";
        finalMcId = member.javaId;
      } else if (member.bedrockId) {
        finalAccountType = "Bedrock";
        finalMcName = member.bedrockUsername || "Unknown";
        finalMcId = member.bedrockId;
      }
    }
  }

  const mcLine =
    finalAccountType && finalMcName && finalMcId
      ? `\n${finalAccountType} - ${escapeMarkdown(finalMcName)} - ${finalMcId}`
      : "";

  const content = `**<@${moderator}>:**\nDiscord - ${escapeMarkdown(username)} - ${id}${mcLine}\n${action}${
    length ? ` - ${length}` : ""
  } - ${reason}`;

  const message = await notebook.send({
    content: content,
    allowedMentions: { parse: [] },
  });

  return message;
}
