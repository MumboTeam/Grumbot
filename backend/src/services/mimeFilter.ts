import { Attachment, DiscordAPIError, Message } from "discord.js";
import { logger } from "../utils/logger.js";

function isImage(attachment: Attachment): boolean {
  const mimeType = attachment.contentType?.split(";")[0]?.trim().toLowerCase();
  // attachments only have dimension properties if discord can actually render them
  // making sure they exist should stop the occasional files we see that are images, but don't embed
  return (
    Boolean(mimeType?.startsWith("image/")) &&
    attachment.width !== null &&
    attachment.width > 0 &&
    attachment.height !== null &&
    attachment.height > 0
  );
}

function getAttachments(message: Message<true>): Attachment[] {
  const attachments = [...message.attachments.values()];
  for (const snapshot of message.messageSnapshots.values()) {
    attachments.push(...snapshot.attachments.values());
  }
  return attachments;
}

export async function filterMessage(message: Message<true>): Promise<boolean> {
  const attachments = getAttachments(message);
  if (attachments.length == 0) return false;
  if (attachments.every(isImage)) return false;

  try {
    await message.delete();
  } catch (err) {
    logger.error(
      `Failed to delete non-image message from ${message.author.username}`,
      err,
    );
    return false;
  }

  try {
    const warning = await message.channel.send({
      content: `<@${message.author.id}> Only images are allowed in this channel`,
      allowedMentions: { users: [message.author.id] },
    });

    const timer = setTimeout(() => {
      warning.delete().catch((err) => {
        logger.warn("Failed to delete non-image warning", err);
      });
    }, 5000);
    timer.unref();
  } catch (err) {
    logger.error(
      `Failed to send non-image warning for ${message.author.username}`,
      err,
    );
  }

  return true;
}
