import { Request, Response } from "express";
import {
  Client,
  DiscordAPIError,
  GuildMember,
  RESTJSONErrorCodes,
} from "discord.js";
import { setTimeout } from "timers/promises";
import { Op } from "sequelize";
import db from "../../../models/index.js";
import config from "../../../config.js";
import { fromMillis } from "../../../utils/time.js";
import {
  getBanMessage,
  getLevelMessage,
  getMemberNotInServerMessage,
  getNotWhitelistedMessage,
} from "../../../templates/minecraftMessages.js";
import type { MemberInstance } from "../../../models/member.js";
import { levelForXp } from "../../../xp/index.js";
import { logger } from "../../../utils/logger.js";

const { Case, Member, McCode } = db;

// The mod gives up on the whitelist check after 5 seconds, so don't let a slow Discord API use that up
const DISCORD_TIMEOUT_MS = 1500;

/**
 * The player's guild member, from the cache if possible.
 * Returns "left" if Discord says they aren't in the server, or null if Discord couldn't tell us in time.
 */
const fetchGuildMember = async (
  client: Client,
  id: string,
): Promise<GuildMember | "left" | null> => {
  const guild = client.guilds.cache.get(config.guildId);
  if (!guild) return null;

  return Promise.race([
    guild.members.fetch(id).catch((error) => {
      if (
        error instanceof DiscordAPIError &&
        error.code === RESTJSONErrorCodes.UnknownMember
      ) {
        return "left" as const;
      }
      logger.warn(`Failed to fetch guild member ${id}:`, error);
      return null;
    }),
    setTimeout(DISCORD_TIMEOUT_MS, null),
  ]);
};

/**
 * The Discord name and role colours shown on the player's name in Minecraft chat. The database is only
 * a fallback: it has no gradients, and isn't updated when a role is recoloured or the bot is offline.
 */
const getDiscordProfile = (
  member: MemberInstance,
  guildMember: GuildMember | null,
) => {
  if (!guildMember) {
    return {
      displayName: member.displayname ?? member.username,
      username: member.username,
      colors: member.color ? [member.color] : [],
    };
  }

  // One colour, two for a gradient role or three for a holographic one
  const roleColors = guildMember.roles.color?.colors;
  return {
    displayName: guildMember.displayName,
    username: guildMember.user.username,
    colors: [
      roleColors?.primaryColor,
      roleColors?.secondaryColor,
      roleColors?.tertiaryColor,
    ].filter((color) => color != null),
  };
};

export const checkWhitelist = (client: Client) => {
  return async (req: Request, res: Response) => {
    try {
      const { uuid, name, spooncraft, level, type } = req.body;

      if (!uuid) {
        return res.status(400).json({ error: "uuid is required" });
      }

      const member = await Member.findOne({
        where: {
          [Op.or]: [{ javaId: uuid }, { bedrockId: uuid }],
        },
      });

      if (member) {
        if (!member.inServer) {
          return res.status(200).json({
            allowed: false,
            kickMessage: getMemberNotInServerMessage(),
          });
        }

        const guildMember = await fetchGuildMember(client, member.id);
        if (guildMember === "left") {
          return res.status(200).json({
            allowed: false,
            kickMessage: getMemberNotInServerMessage(),
          });
        }

        // Update username if provided
        if (name) {
          const fgPrefix = config.minecraft.FgPrefix;
          if (name.startsWith(fgPrefix)) {
            const cleanName = name.slice(fgPrefix.length);
            if (member.bedrockUsername != cleanName) {
              await member.update({ bedrockUsername: cleanName });
            }
          } else {
            if (member.javaUsername != name) {
              await member.update({ javaUsername: name });
            }
          }
        }

        if (!["spooncraft", "events"].includes(type)) {
          return res
            .status(400)
            .json({ error: "Invalid type. Must be 'spooncraft' or 'events'." });
        }

        // Check for Bans
        const ban = await Case.findOne({
          where: {
            memberId: member.id,
            action: { [Op.or]: ["ban", "unban"] },
            context: type,
          },
          attributes: {
            exclude: ["id", "memberId", "moderatorId", "notebookMsgId"],
          },
          order: [["createdAt", "DESC"]],
          include: [
            {
              model: Member,
              as: "moderator",
              attributes: ["javaUsername", "bedrockUsername"],
            },
          ],
        });

        if (ban && ban.action === "ban") {
          let active = true;
          let expiryStr = "";

          if (ban.length) {
            const expiryTime = new Date(ban.createdAt).getTime() + ban.length;
            if (Date.now() > expiryTime) {
              active = false;
            } else {
              const remaining = expiryTime - Date.now();
              expiryStr = fromMillis(remaining) || "Unknown time";
            }
          }

          if (active) {
            const moderatorName =
              ban.moderator?.javaUsername ||
              ban.moderator?.bedrockUsername ||
              "Console";

            const kickMessage = getBanMessage({
              reason: ban.reason || "No reason provided",
              expiryStr: ban.length ? expiryStr : undefined,
              moderatorName,
            });

            return res.status(200).json({ allowed: false, kickMessage });
          }
        }

        if (type) {
          const typeStr = String(type).toLowerCase();

          if (typeStr === "events") {
            const requiredLevel = config.minecraft.eventsLevel;
            if (levelForXp(member.xp || 0) < requiredLevel) {
              return res.status(200).json({
                allowed: false,
                kickMessage: getLevelMessage(),
              });
            }
          } else if (typeStr === "spooncraft") {
            if (!member.spooncraft) {
              return res.status(200).json({
                allowed: false,
                kickMessage: getLevelMessage(),
              });
            }
          }
        } else {
          // Spooncraft Check
          if (spooncraft && !member.spooncraft) {
            return res.status(200).json({
              allowed: false,
              kickMessage: getLevelMessage(),
            });
          }

          // Level Check
          if (level && levelForXp(member.xp || 0) < level) {
            return res.status(200).json({
              allowed: false,
              kickMessage: getLevelMessage(),
            });
          }
        }

        // Check for active Mute
        const mute = await Case.findOne({
          where: {
            memberId: member.id,
            action: { [Op.or]: ["mute", "unmute"] },
            context: type,
          },
          order: [["createdAt", "DESC"]],
        });

        let muteExpiry: number | null = null;
        if (mute && mute.action === "mute") {
          if (mute.length) {
            const expiryTime = new Date(mute.createdAt).getTime() + mute.length;
            if (Date.now() < expiryTime) {
              muteExpiry = expiryTime;
            }
          } else {
            // Permanent Mute
            muteExpiry = -1;
          }
        }

        res.status(200).json({
          allowed: true,
          kickMessage: null,
          muteExpiry,
          discord: getDiscordProfile(member, guildMember),
        });
      } else {
        // Link Flow
        let codeEntry = await McCode.findOne({
          where: {
            [Op.or]: [{ javaId: uuid }, { bedrockId: uuid }],
          },
        });

        if (!codeEntry) {
          const characters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
          let code = "";
          for (let i = 0; i < 4; i++) {
            code += characters.charAt(
              Math.floor(Math.random() * characters.length),
            );
          }
          // Check if user is bedrock (len 16)
          const isBedrock = uuid.length === 16;

          codeEntry = await McCode.create({
            code,
            username: name,
            javaId: isBedrock ? null : uuid,
            bedrockId: isBedrock ? uuid : null,
          });
        }

        const kickMessage = getNotWhitelistedMessage(codeEntry.code);
        res.status(200).json({ allowed: false, kickMessage });
      }
    } catch (error) {
      logger.error(error);
      res.status(500).json({ error: "Internal Server Error" });
    }
  };
};
