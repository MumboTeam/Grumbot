import { Request, Response } from "express";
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
import { levelForXp } from "../../../xp/index.js";
import { logger } from "../../../utils/logger.js";

const { Case, Member, McCode } = db;

export const checkWhitelist = async (req: Request, res: Response) => {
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

      const capitalizedType = type
        ? String(type).charAt(0).toUpperCase() + String(type).slice(1)
        : "Spooncraft";

      if (!["Spooncraft", "Events"].includes(capitalizedType)) {
        return res
          .status(400)
          .json({ error: "Invalid type. Must be 'spooncraft' or 'events'." });
      }

      // Check for Bans
      const ban = await Case.findOne({
        where: {
          memberId: member.id,
          action: { [Op.or]: ["Ban", "Unban"] },
          context: capitalizedType,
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

      if (ban && ban.action === "Ban") {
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
          action: { [Op.or]: ["Mute", "Unmute"] },
          context: capitalizedType,
        },
        order: [["createdAt", "DESC"]],
      });

      let muteExpiry: number | null = null;
      if (mute && mute.action === "Mute") {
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

      res.status(200).json({ allowed: true, kickMessage: null, muteExpiry });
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
