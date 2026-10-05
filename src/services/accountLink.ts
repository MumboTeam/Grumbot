import {
  Message,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ComponentType,
} from "discord.js";
import db from "../models/index.js";
import { CUSTOM_ISSUE } from "../templates/errors.js";
import config from "../config.js";
import * as xp from "../xp/index.js";
import { McCodeInstance } from "../models/mcCode.js";
import { MemberInstance, MemberAttributes } from "../models/member.js";
import { grantSpooncraftRole } from "./joinSpooncraft.js";
import { logger } from "../utils/logger.js";

const { Member, McCode } = db;
const LINK_CONFIRM_TIME = 60 * 1000;

export async function handleLinkMessage(message: Message) {
  // Basic Validation
  if (message.content.length !== 4) return;

  // Fetch Data
  const codeEntry = await McCode.findOne({ where: { code: message.content } });
  if (!codeEntry) {
    // Because we cannot use ephemeral messages in reply to a regular message
    // This hacky workaround strips the embed out of the custom issue template
    // and sends it as a normal message. There's almost certainly a better way to do this
    return message.reply({ embeds: CUSTOM_ISSUE("Invalid code").embeds });
  }

  const member = await Member.findOne({ where: { id: message.author.id } });
  if (!member || !member.inServer) {
    return message.reply(
      "You must be a member of the server to link your account\ndiscord.gg/yPafK59A8b",
    );
  }

  // Check for Existing Links on THIS platform
  if (hasExistingLink(member, codeEntry)) {
    return message.reply({
      embeds: CUSTOM_ISSUE(
        "You already have an account linked for this platform! If you believe this is an error, please contact an admin.",
      ).embeds,
    });
  }

  // Route to specific handler
  if (codeEntry.bedrockId) {
    await linkBedrock(member, codeEntry, message);
  } else {
    await linkJava(member, codeEntry, message);
  }
}

// --- Platform Handlers ---

async function linkBedrock(
  member: MemberInstance,
  codeEntry: McCodeInstance,
  message: Message,
) {
  // Bedrock linking is simple, we just do it (Nike?)
  await executeLink(member, {
    bedrockId: codeEntry.bedrockId,
    bedrockUsername: codeEntry.username,
  });

  await message.reply(
    `Successfully linked your Bedrock account (**${codeEntry.username}**)!`,
  );

  await postLink(member, message);
  await codeEntry.destroy();
}

async function linkJava(
  member: MemberInstance,
  codeEntry: McCodeInstance,
  message: Message,
) {
  // Java Linking on the other hand sucks
  // If they ALREADY have a Bedrock account linked, we warn them because linking a Java
  // account will erase all of their Bedrock progress

  if (member.bedrockId) {
    await requestOverwriteConfirmation(member, codeEntry, message);
  } else {
    await executeLink(member, {
      javaId: codeEntry.javaId ?? undefined,
      javaUsername: codeEntry.username,
    });

    await message.reply(
      `Successfully linked your Java account (**${codeEntry.username}**)!`,
    );

    await postLink(member, message);
    await codeEntry.destroy();
  }
}

// --- Helpers ---

function hasExistingLink(
  member: MemberInstance,
  codeEntry: McCodeInstance,
): boolean {
  return !!(
    (codeEntry.bedrockId && member.bedrockId) ||
    (codeEntry.javaId && member.javaId)
  );
}

async function executeLink(
  member: MemberInstance,
  updates: Partial<MemberAttributes>,
) {
  await member.update(updates);
}

async function requestOverwriteConfirmation(
  member: MemberInstance,
  codeEntry: McCodeInstance,
  message: Message,
) {
  const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder()
      .setCustomId("confirm_link")
      .setLabel("Yes")
      .setStyle(ButtonStyle.Success),
    new ButtonBuilder()
      .setCustomId("cancel_link")
      .setLabel("No")
      .setStyle(ButtonStyle.Danger),
  );

  const response = await message.reply({
    content:
      "You already have a Bedrock account linked. Linking a Java account will overwrite the existing data. Make sure you have all of your items and progress saved. Are you sure you want to proceed?",
    components: [row],
  });

  const collector = response.createMessageComponentCollector({
    componentType: ComponentType.Button,
    filter: (i) => i.user.id === message.author.id,
    time: LINK_CONFIRM_TIME,
  });

  collector.on("collect", async (interaction) => {
    try {
      collector.stop();
      if (interaction.customId === "confirm_link") {
        await executeLink(member, {
          javaId: codeEntry.javaId ?? undefined,
          javaUsername: codeEntry.username,
        });

        await interaction.update({
          content: `Successfully linked your Java account (**${codeEntry.username}**)!`,
          components: [],
        });

        await postLink(member, message);
        await codeEntry.destroy();
      } else {
        await interaction.update({
          content: "Cancelled account linking.",
          components: [],
        });
      }
    } catch {
      /* ignore */
    }
  });
}

async function postLink(member: MemberInstance, message: Message) {
  if (!member.xp) return;

  const currentLevel = xp.levelForXp(member.xp);
  const targetLevel = config.minecraft.spooncraftLevel;

  if (currentLevel >= targetLevel) {
    try {
      const guild = await message.client.guilds.fetch(config.guildId);
      const guildMember = await guild.members.fetch(member.id);

      if (guildMember) {
        grantSpooncraftRole(guildMember);
      }
    } catch (e) {
      logger.error("[AccountLink] Failed to add reward role:", e);
    }
  }
}
