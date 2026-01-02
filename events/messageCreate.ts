import {
  Events,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ComponentType,
  Message,
} from "discord.js";
import config from "../config/index.js";
import db from "../models/index.js";
import * as xp from "../xp/index.js";
import { createGeyserLink } from "../utils/floodgate.js";
import { CUSTOM_ISSUE } from "../utils/errors.js";

const { Case, McCode, Member } = db;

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

async function discordNotebookMessage(message: Message) {
  if (!message.reference) return;

  const replied = await message.channel.messages.fetch(
    message.reference.messageId!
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

async function directMessage(message: Message) {
  if (message.content.length == 4) {
    const codeEntry = await McCode.findOne({
      where: { code: message.content },
    });

    if (codeEntry) {
      const member = await Member.findOne({
        where: { id: message.author.id },
      });

      if (!member) {
        return message.reply(
          "You must be a member of the server to link your account\ndiscord.gg/yPafK59A8b"
        );
      }

      // Check if already linked
      if (
        (codeEntry.bedrockId && member.bedrockId) ||
        (codeEntry.javaId && member.javaId)
      ) {
        return message.reply(
          CUSTOM_ISSUE(
            "You already have an account linked for this platform! If you believe this is an error, please contact an admin."
          )
        );
      }

      // Linking Bedrock
      if (codeEntry.bedrockId) {
        await member.update({
          bedrockId: codeEntry.bedrockId,
          bedrockUsername: codeEntry.username,
        });

        // If they already have a Java account, link in Geyser
        if (member.javaId) {
          await createGeyserLink(
            codeEntry.bedrockId,
            member.javaId!,
            member.javaUsername!
          );
        }

        await message.reply(
          `Successfully linked your Bedrock account (**${codeEntry.username}**)!`
        );
        await codeEntry.destroy();
      }
      // Linking Java
      else {
        // If they already have a Bedrock account, warn and confirm
        if (member.bedrockId) {
          const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
            new ButtonBuilder()
              .setCustomId("confirm_link")
              .setLabel("Yes")
              .setStyle(ButtonStyle.Success),
            new ButtonBuilder()
              .setCustomId("cancel_link")
              .setLabel("No")
              .setStyle(ButtonStyle.Danger)
          );

          const response = await message.reply({
            content:
              "You already have a Bedrock account linked. Linking a Java account will overwrite the existing data. Make sure you have all of your items and progress saved. Are you sure you want to proceed?",
            components: [row],
          });

          const collector = response.createMessageComponentCollector({
            componentType: ComponentType.Button,
            filter: (i) => i.user.id === message.author.id,
            time: 60000,
          });

          collector.on("collect", async (interaction) => {
            if (interaction.customId === "confirm_link") {
              await member.update({
                javaId: codeEntry.javaId ?? undefined,
                javaUsername: codeEntry.username,
              });

              await createGeyserLink(
                member.bedrockId!,
                codeEntry.javaId!,
                codeEntry.username
              );

              await interaction.update({
                content: `Successfully linked your Java account (**${codeEntry.username}**)!`,
                components: [],
              });
              await codeEntry.destroy();
            } else {
              await interaction.update({
                content: "Cancelled account linking.",
                components: [],
              });
            }
          });
        } else {
          // No Bedrock account, just link
          await member.update({
            javaId: codeEntry.javaId ?? undefined,
            javaUsername: codeEntry.username,
          });

          await message.reply(
            `Successfully linked your Java account (**${codeEntry.username}**)!`
          );
          await codeEntry.destroy();
        }
      }
    } else {
      await message.reply(CUSTOM_ISSUE("Invalid code"));
    }
  }
}

export default {
  name: Events.MessageCreate,
  async execute(message: Message) {
    if (message.author.bot) return;

    if (!message.inGuild()) {
      directMessage(message).catch(console.error);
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
