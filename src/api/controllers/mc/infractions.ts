import { Request, Response } from "express";
import { Op } from "sequelize";
import { Client } from "discord.js";
import db from "../../../models/index.js";
import logNotebook from "../../../notebooks/mcNotebook.js";
import { fromMillis } from "../../../utils/time.js";
import config from "../../../config.js";

const { Case, Member } = db;

export const createInfraction = (client: Client) => {
  return async (req: Request, res: Response) => {
    try {
      const { playerId, playerName, moderatorId, action, length, reason } =
        req.body;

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
        context: "Spooncraft",
      });

      // If we are perma-banning somebody, then they shouldn't be able to see the spooncraft channels
      if (action === "Ban" && !length) {
        try {
          const guild = client.guilds.cache.get(config.guildId);
          if (guild) {
            const discordMember = await guild.members.fetch(member.id);
            if (
              discordMember &&
              discordMember.roles.cache.has(
                config.minecraft.SpooncraftPlayerRole,
              )
            ) {
              await discordMember.roles.remove(
                config.minecraft.SpooncraftPlayerRole,
              );
            }
          }
        } catch (error) {
          console.error("Failed to remove Spooncraft role:", error);
        }
      }

      res.status(201).json(newCase);
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: "Internal Server Error" });
    }
  };
};
