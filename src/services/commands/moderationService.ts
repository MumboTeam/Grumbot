import { Client, EmbedBuilder, User } from "discord.js";
import { Op } from "sequelize";
import db from "../../models/index.js";
import config from "../../config.js";

import logDcNotebook from "../../notebooks/dcNotebook.js";
import logMcNotebook from "../../notebooks/mcNotebook.js";
import logEventsNotebook from "../../notebooks/eventsNotebook.js";

import { publishInfraction } from "../../services/redisPublisher.js";
import {
  scheduleBanTimer,
  cancelBanTimer,
} from "../../services/banScheduler.js";
import {
  scheduleMuteTimer,
  cancelMuteTimer,
} from "../../services/muteScheduler.js";
import { fromMillis } from "../../utils/time.js";
import { logger } from "../../utils/logger.js";
import { MemberInstance, MinecraftAccount } from "../../models/member.js";
import { CaseInstance } from "../../models/case.js";

const { Case, Member } = db;

export type ModerationAction =
  | "ban"
  | "unban"
  | "kick"
  | "mute"
  | "unmute"
  | "warn"
  | "verbal";
export type ModerationContext = "discord" | "spooncraft" | "events";

export interface ModerationOptions {
  client: Client;
  action: ModerationAction;
  context: ModerationContext;
  reason: string;
  duration?: number | null;

  targetId: string;
  targetSource: "discord" | "minecraft";

  moderatorId: string;
  moderatorSource: "discord" | "minecraft";

  minecraftTargetName?: string;
  isNative?: boolean;
}

export interface ModerationResult {
  success: boolean;
  dm: boolean;
  error?: string;
  replyMessage?: string;
  targetUsername?: string;
}

// ------------------------------------------------------------------------------------------------ //
//                                     Core Business Logic                                          //
// ------------------------------------------------------------------------------------------------ //

export async function executeModerationAction(
  options: ModerationOptions,
): Promise<ModerationResult> {
  try {
    // Fetch Discord users if applicable (so we can use findorcreate later)
    let targetDiscordUser =
      options.targetSource === "discord"
        ? options.client.users.cache.get(options.targetId) ||
          (await options.client.users.fetch(options.targetId).catch(() => null))
        : null;

    let moderatorDiscordUser =
      options.moderatorSource === "discord"
        ? options.client.users.cache.get(options.moderatorId) ||
          (await options.client.users
            .fetch(options.moderatorId)
            .catch(() => null))
        : null;

    // Resolve database entities
    const targetMember = await resolveMember(
      options.targetId,
      options.targetSource,
      targetDiscordUser?.username,
    );
    const moderatorMember = await resolveMember(
      options.moderatorId,
      options.moderatorSource,
      moderatorDiscordUser?.username,
    );

    if (!targetMember)
      return {
        success: false,
        dm: false,
        error: "Target member not found in database.",
      };
    if (!moderatorMember)
      return {
        success: false,
        dm: false,
        error: "Moderator not found in database.",
      };

    // Fetch targetDiscordUser if target was Minecraft
    if (!targetDiscordUser && targetMember.id) {
      targetDiscordUser =
        options.client.users.cache.get(targetMember.id) ||
        (await options.client.users.fetch(targetMember.id).catch(() => null));
    }

    if (!moderatorDiscordUser && moderatorMember.id) {
      moderatorDiscordUser =
        options.client.users.cache.get(moderatorMember.id) ||
        (await options.client.users
          .fetch(moderatorMember.id)
          .catch(() => null));
    }

    const targetUsername =
      targetDiscordUser?.username ||
      targetMember.username ||
      options.minecraftTargetName ||
      "Unknown User";
    const moderatorUsername =
      moderatorDiscordUser?.username ||
      moderatorMember.username ||
      "Unknown Moderator";

    // Prereqs based on context (really just spooncraft right now)
    const mcAccount = targetMember.getPrimaryMinecraftAccount();
    if (options.context === "spooncraft") {
      if (!targetMember.spooncraft) {
        return {
          success: false,
          dm: false,
          error: `You can only ${options.action} members that are already a part of spooncraft.`,
        };
      } else if (!mcAccount.mcId || !mcAccount.accountType) {
        return {
          success: false,
          dm: false,
          error: "The target user does not have a Minecraft account linked.",
        };
      }
    }

    // Notebook Logging
    let notebookMsgId: string | undefined = undefined;
    const msg = await executeNotebookLogging(
      options,
      targetMember,
      targetUsername,
      moderatorDiscordUser,
      mcAccount,
    );
    notebookMsgId = msg.id;

    // save to database
    const createdCase = await Case.create({
      memberId: targetMember.id,
      moderatorId: moderatorMember.id,
      action: options.action,
      reason: options.reason,
      length: options.duration ?? undefined,
      notebookMsgId: notebookMsgId,
      context: options.context,
    });

    let dmSent = false;
    if (!options.isNative) {
      // Discord Effects (DM, Roles, Timing out, Banning)
      dmSent = await executeDiscordEffects(
        options,
        targetMember,
        targetDiscordUser,
        targetUsername,
      );

      // Integrations (Timers, Redis)
      await executeIntegrations(
        options,
        targetMember,
        mcAccount,
        moderatorUsername,
        createdCase,
      );
    }

    // Format Result
    const durationSuffix = options.duration
      ? ` for ${fromMillis(options.duration)}`
      : "";
    const actionPastTense =
      {
        ban: "banned",
        unban: "unbanned",
        kick: "kicked",
        mute: "muted",
        unmute: "unmuted",
        warn: "warned",
        verbal: "verbaled",
      }[options.action] || "infracted";

    return {
      success: true,
      dm: dmSent,
      targetUsername: targetUsername,
      replyMessage: `<:succeed:1420296192302121001> ***${options.action === "verbal" ? `Verbal for ${targetUsername} logged` : `${targetUsername} was ${actionPastTense}`}${options.context !== "discord" && options.action !== "verbal" ? ` (${options.context})` : ""}*** | ${options.reason}${durationSuffix}`,
    };
  } catch (err) {
    logger.error(`Error in executeModerationAction (${options.action}):`, err);
    return {
      success: false,
      dm: false,
      error:
        "An unexpected error occurred while executing the moderation action.",
    };
  }
}

// ------------------------------------------------------------------------------------------------ //
//                                          Helpers                                                 //
// ------------------------------------------------------------------------------------------------ //

async function resolveMember(
  id: string,
  source: "discord" | "minecraft",
  dsUsername?: string,
) {
  if (source === "discord") {
    if (dsUsername) {
      const [member] = await Member.findOrCreate({
        where: { id: id },
        defaults: { id: id, username: dsUsername },
      });
      return member;
    } else {
      return await Member.findOne({ where: { id: id } });
    }
  } else {
    // Minecraft is the source
    return await Member.findOne({
      where: {
        [Op.or]: [{ javaId: id }, { bedrockId: id }],
      },
    });
  }
}

async function executeNotebookLogging(
  options: ModerationOptions,
  targetMember: MemberInstance,
  targetUsername: string,
  moderatorDiscordUser: User | null,
  mcAccount: MinecraftAccount,
) {
  const durationText = options.duration ? fromMillis(options.duration) : null;
  const isSpooncraft = options.context === "spooncraft";
  const isEvents = options.context === "events";

  if (isSpooncraft || isEvents) {
    const logNotebook = isEvents ? logEventsNotebook : logMcNotebook;
    const accountType =
      mcAccount.accountType ||
      (options.targetId.length === 16 ? "Bedrock" : "Java");
    const mcId = mcAccount.mcId || options.targetId;
    const mcName = mcAccount.mcName || options.minecraftTargetName || "Unknown";

    return await logNotebook(
      options.client,
      moderatorDiscordUser?.id || "Unknown",
      targetUsername,
      targetMember.id,
      accountType,
      mcName,
      mcId,
      options.action,
      durationText,
      options.reason,
    );
  } else {
    return await logDcNotebook(
      options.client,
      options.moderatorId,
      targetUsername,
      targetMember.id,
      options.action,
      options.reason,
      durationText,
    );
  }
}

async function executeDiscordEffects(
  options: ModerationOptions,
  dbMember: MemberInstance,
  discordUser: User | null,
  targetUsername: string,
): Promise<boolean> {
  let dmSent = false;
  const guild = options.client.guilds.cache.get(config.guildId);
  if (!guild) return dmSent;

  const discordMember = await guild.members
    .fetch(dbMember.id)
    .catch(() => null);

  // DM
  if (discordUser && options.action !== "verbal") {
    const alertColors = {
      ban: config.colors.alert,
      warn: config.colors.alert,
      mute: config.colors.alert,
      unban: config.colors.success,
      unmute: config.colors.success,
    };
    const embedColor =
      alertColors[options.action as keyof typeof alertColors] ||
      config.colors.alert;
    const durationSuffix =
      options.duration &&
      (options.action === "ban" || options.action === "mute")
        ? ` for ${fromMillis(options.duration)}`
        : "";

    let dmDesc = "";
    if (options.action === "ban" || options.action === "unban") {
      dmDesc = `***You were ${options.action}ned from ${guild.name}${durationSuffix}${options.context !== "discord" ? ` (${options.context})` : ""}*** | ${options.reason}`;
    } else if (options.action === "kick") {
      dmDesc = `***You were kicked from ${guild.name}${options.context !== "discord" ? ` (${options.context})` : ""}*** | ${options.reason}`;
    } else if (options.action === "mute") {
      dmDesc = `You were muted in ${guild.name}${durationSuffix}${options.reason ? ` | ${options.reason}` : ""}`;
    } else if (options.action === "unmute") {
      dmDesc = `***You were unmuted${options.context !== "discord" ? ` (${options.context})` : ""}*** | ${options.reason}`;
    } else if (options.action === "warn") {
      dmDesc = `***You were warned in ${guild.name}${options.context !== "discord" ? ` (${options.context})` : ""}*** | ${options.reason}`;
    }

    if (dmDesc) {
      const dmEmbed = new EmbedBuilder()
        .setColor(parseInt(embedColor))
        .setDescription(dmDesc);

      try {
        await discordUser.send({ embeds: [dmEmbed] });
        dmSent = true;
      } catch (err) {
        logger.error(
          `Could not DM user ${targetUsername} for ${options.action}:`,
          err,
        );
      }
    }
  }

  // Actions
  if (discordMember) {
    if (options.context === "spooncraft" || options.context === "events") {
      let roleToRem: string | undefined;
      let roleToAdd: string | undefined;

      if (options.context === "spooncraft") {
        if (options.action === "ban" && !options.duration)
          roleToRem = config.minecraft.SpooncraftPlayerRole;
        if (options.action === "unban")
          roleToAdd = config.minecraft.SpooncraftPlayerRole;
        if (options.action === "mute")
          roleToAdd = config.minecraft.spooncraftMutedRoleId;
        if (options.action === "unmute")
          roleToRem = config.minecraft.spooncraftMutedRoleId;
      } else {
        if (options.action === "ban")
          roleToAdd = config.minecraft.eventsBannedRoleId;
        if (options.action === "unban")
          roleToRem = config.minecraft.eventsBannedRoleId;
        if (options.action === "mute")
          roleToAdd = config.minecraft.eventsMutedRoleId;
        if (options.action === "unmute")
          roleToRem = config.minecraft.eventsMutedRoleId;
      }

      if (roleToRem && discordMember.roles.cache.has(roleToRem))
        await discordMember.roles.remove(roleToRem);
      if (roleToAdd && !discordMember.roles.cache.has(roleToAdd))
        await discordMember.roles.add(roleToAdd);
    } else {
      // Discord Context
      if (options.action === "ban")
        await discordMember.ban({ reason: options.reason });
      if (options.action === "kick") await discordMember.kick(options.reason);
      if (options.action === "mute")
        await discordMember.timeout(options.duration ?? null, options.reason);
      if (options.action === "unmute")
        await discordMember.timeout(null, options.reason);
    }
  }

  // Handle discord unban since user is not in guild
  if (options.action === "unban" && options.context === "discord") {
    await guild.members
      .unban(dbMember.id, options.reason)
      .catch((e) =>
        logger.error(
          `Failed native discord unban for ${dbMember.id}:`,
          e.message || e,
        ),
      );
  }

  return dmSent;
}

async function executeIntegrations(
  options: ModerationOptions,
  targetMember: MemberInstance,
  mcAccount: MinecraftAccount,
  modUsername: string,
  createdCase: CaseInstance,
) {
  // Timers
  if (
    options.context === "events" &&
    options.action === "ban" &&
    options.duration
  ) {
    scheduleBanTimer(createdCase);
  } else if (
    (options.context === "events" || options.context === "spooncraft") &&
    options.action === "mute" &&
    options.duration
  ) {
    scheduleMuteTimer(createdCase);
  }

  if (
    options.action === "unban" &&
    (options.context === "spooncraft" || options.context === "events")
  )
    cancelBanTimer(targetMember.id, options.context);
  if (
    options.action === "unmute" &&
    (options.context === "spooncraft" || options.context === "events")
  )
    cancelMuteTimer(targetMember.id, options.context);

  // Redis
  if (options.context === "spooncraft" || options.context === "events") {
    // Only ban, mute, unmute, and warn publish to redis
    // TODO: Add kick
    if (["ban", "mute", "unmute", "warn"].includes(options.action)) {
      if (!mcAccount.mcId) return; // Cant publish without UUID, and if they don't have one linked, they won't be on the server anyways

      await publishInfraction(`${options.context}:infractions`, {
        targetUuid: mcAccount.mcId,
        targetName:
          mcAccount.mcName || options.minecraftTargetName || "Unknown",
        moderatorName: modUsername,
        action: options.action as "warn" | "mute" | "unmute" | "ban",
        reason: options.reason,
        duration:
          options.action === "ban" || options.action === "mute"
            ? options.duration || undefined
            : undefined,
        timestamp: Date.now(),
      });
    }
  }
}
