import { Request, Response } from "express";
import { Op } from "sequelize";
import { Client } from "discord.js";
import db from "../../../models/index.js";
import logMcNotebook from "../../../notebooks/mcNotebook.js";
import logEventsNotebook from "../../../notebooks/eventsNotebook.js";
import { fromMillis } from "../../../utils/time.js";
import config from "../../../config.js";
import { logger } from "../../../utils/logger.js";

const { Case, Member } = db;

export const createInfraction = (client: Client) => {
  return async (req: Request, res: Response) => {
    try {
      const {
        playerId,
        playerName,
        moderatorId,
        action,
        length,
        reason,
        type,
      } = req.body;

      if (!playerId || !playerName || !moderatorId || !action || !reason) {
        return res.status(400).json({ error: "All fields are required" });
      }

      const [member, moderator] = await Promise.all([
        Member.findOne({
          where: {
            [Op.or]: [{ javaId: playerId }, { bedrockId: playerId }],
          },
        }),
        Member.findOne({
          where: {
            [Op.or]: [{ javaId: moderatorId }, { bedrockId: moderatorId }],
          },
        }),
      ]);

      if (!member) {
        return res.status(400).json({ error: "Member not found" });
      }

      if (!moderator) {
        return res.status(400).json({ error: "Moderator not found" });
      }

      const capitalizedType = (
        type
          ? String(type).charAt(0).toUpperCase() + String(type).slice(1)
          : "Spooncraft"
      ) as "Spooncraft" | "Events";

      if (!["Spooncraft", "Events"].includes(capitalizedType)) {
        return res
          .status(400)
          .json({ error: "Invalid type. Must be 'spooncraft' or 'events'." });
      }

      const logNotebook =
        capitalizedType === "Events" ? logEventsNotebook : logMcNotebook;

      const notebookMsg = await logNotebook(
        client,
        moderator.id,
        member.username,
        member.id,
        // If the legth is 16, it's a bedrock Xuid
        playerId.length == 16 ? "Bedrock" : "Java",
        playerName,
        playerId,
        action,
        length ? fromMillis(length) : null,
        reason,
      );

      const newCase = await Case.create({
        memberId: member.id,
        moderatorId: moderator.id,
        action,
        length,
        reason,
        notebookMsgId: notebookMsg.id,
        context: capitalizedType,
      });

      // Handle Role updates
      try {
        const guild = client.guilds.cache.get(config.guildId);
        if (guild) {
          const discordMember = await guild.members
            .fetch(member.id)
            .catch(() => null);
          if (discordMember) {
            let roleToRem: string | undefined;
            let roleToAdd: string | undefined;

            if (capitalizedType === "Spooncraft") {
              if (action === "Ban") {
                if (!length) roleToRem = config.minecraft.SpooncraftPlayerRole;
              } else if (action === "Unban") {
                roleToAdd = config.minecraft.SpooncraftPlayerRole;
              } else if (action === "Mute") {
                roleToAdd = config.minecraft.spooncraftMutedRoleId;
              } else if (action === "Unmute") {
                roleToRem = config.minecraft.spooncraftMutedRoleId;
              }
            } else if (capitalizedType === "Events") {
              if (action === "Ban") {
                roleToAdd = config.minecraft.eventsBannedRoleId;
              } else if (action === "Unban") {
                roleToRem = config.minecraft.eventsBannedRoleId;
              } else if (action === "Mute") {
                roleToAdd = config.minecraft.eventsMutedRoleId;
              } else if (action === "Unmute") {
                roleToRem = config.minecraft.eventsMutedRoleId;
              }
            }

            if (roleToRem && discordMember.roles.cache.has(roleToRem)) {
              await discordMember.roles.remove(roleToRem);
            }
            if (roleToAdd && !discordMember.roles.cache.has(roleToAdd)) {
              await discordMember.roles.add(roleToAdd);
            }
          }
        }
      } catch (error) {
        logger.error(
          `Failed to handle discord roles for ${capitalizedType} ${action}:`,
          error,
        );
      }

      res.status(201).json(newCase);
    } catch (error) {
      logger.error(error);
      res.status(500).json({ error: "Internal Server Error" });
    }
  };
};
