import { Message, GuildMember } from "discord.js";
import { Op } from "sequelize";
import db from "../models/index.js";
import config from "../config.js";
import CooldownMap from "./cooldownMap.js";
import formatPlaceholders from "../utils/formatPlaceholders.js";
import xpService from "../services/xpService.js";
import { grantSpooncraftRole } from "../services/joinSpooncraft.js";
import { recordLevelUp } from "../services/activityStats.js";
import { logger } from "../utils/logger.js";

const { Member } = db;

const cooldown = new CooldownMap();

// budget `exec`
const xpForLevelFunc = new Function("x", `return ${config.xp.curve};`) as (
  x: number,
) => number;

export function xpForLevel(level: number): number {
  return xpForLevelFunc(level);
}

export function levelForXp(xp: number): number {
  if (xp < 0) return 0;

  // quick check for low xp
  if (xp < xpForLevel(1)) return 0;

  // find an upper bound
  let high = 1;
  while (xpForLevel(high) <= xp) {
    high *= 2;
  }

  // binary search between high/2 and high
  let low = Math.floor(high / 2);
  while (low < high) {
    const mid = Math.floor((low + high + 1) / 2);
    if (xpForLevel(mid) <= xp) low = mid;
    else high = mid - 1;
  }

  return low;
}

export async function getRank(xp: number): Promise<number> {
  const higherRankedCount = await Member.count({
    where: { xp: { [Op.gt]: xp }, inServer: true },
  });

  return higherRankedCount + 1;
}

export async function awardXp(guildMember: GuildMember, amount: number) {
  const [member] = await Member.findOrCreate({
    where: { id: guildMember.id },
    defaults: {
      id: guildMember.id,
      username: guildMember.user.username,
      displayname: guildMember.displayName,
      nickname: guildMember.nickname ?? undefined,
      avatar: guildMember.displayAvatarURL(),
      color: guildMember.displayColor,
      inServer: true,
    },
  });

  const newXp = (member.xp ?? 0) + amount;
  const newLevel = levelForXp(newXp);
  const leveledUp = newLevel > levelForXp(member.xp ?? 0);

  await member.update({
    xp: newXp,
    username: guildMember.user.username,
    displayname: guildMember.displayName,
    nickname: guildMember.nickname ?? undefined,
    avatar: guildMember.displayAvatarURL(),
    color: guildMember.displayColor,
    inServer: true,
    lastActiveAt: new Date(),
  });

  return { leveledUp, newLevel, member };
}

export async function onMessage(message: Message) {
  if (config.ignoredChannels.includes(message.channelId)) {
    return;
  }

  if (cooldown.onCooldown(message.author.id)) {
    return;
  }

  // Set cooldown IMMEDIATELY to prevent race conditions
  cooldown.set(message.author.id, config.xp.cooldown * 1000);

  if (!message.member) return;

  try {
    const baseXp = Math.floor(
      Math.random() * (config.xp.awardMax - config.xp.awardMin + 1) +
        config.xp.awardMin,
    );

    const multiplier = await xpService.getMultiplier(
      message.member,
      message.channelId,
    );
    const finalXp = Math.floor(baseXp * multiplier);

    if (finalXp > 0) {
      const { leveledUp, newLevel, member } = await awardXp(
        message.member,
        finalXp,
      );

      if (leveledUp) {
        recordLevelUp();
        if (config.xp.levelUpMessages) {
          await message.reply(
            formatPlaceholders(config.xp.levelUpMessage, {
              user: message.author.toString(),
              level: newLevel.toString(),
            }),
          );
        }

        const rewardRoleId = config.xp.rewards?.[newLevel.toString()];
        if (rewardRoleId) {
          const role = message.guild?.roles.cache.get(rewardRoleId);
          if (role) {
            await message.member.roles.add(role).catch((err) => {
              logger.error(
                `Failed to add role ${role.name} to ${message.author.tag}:`,
                err,
              );
            });
          }
        }

        if (
          newLevel === config.minecraft.spooncraftLevel &&
          member.isLinked()
        ) {
          grantSpooncraftRole(message.member);
        }
      }
    }
  } catch (error) {
    logger.error("Error awarding XP:", error);
    // Remove cooldown if it failed?
  }
}
