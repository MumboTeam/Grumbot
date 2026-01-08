import express, { Request, Response } from "express";
import { Op } from "sequelize";
import db from "../../models/index.js";
import notebook from "../../notebooks/mcNotebook.js";
import { fromMillis } from "../../utils/time.js";
import config from "../../config.js";
import { Client } from "discord.js";
import { McCaseInstance } from "../../models/mcCase.js";

const { McCase, Member, ApiKey, McCode } = db;
const router = express.Router();

interface WhitelistResponse {
  recognized: boolean;
  spooncraft: boolean | undefined;
  ban?: McCaseInstance;
}

export default (client: Client) => {
  router.use(async (req: Request, res: Response, next) => {
    const authHeader = req.headers.authorization;

    if (!authHeader) {
      return res.status(401).json({ error: "Unauthorized: Missing API Key" });
    }

    try {
      const validKey = await ApiKey.findOne({
        where: { key: authHeader },
      });

      if (!validKey) {
        return res.status(401).json({ error: "Unauthorized: Invalid API Key" });
      }

      next();
    } catch (error) {
      console.error("Auth Error:", error);
      return res.status(500).json({ error: "Internal Server Error" });
    }
  });

  router.post("/infractions", async (req: Request, res: Response) => {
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

      const notebookMsg = await notebook(
        client,
        member.username,
        member.id,
        // If the legth is 16, it's a bedrock Xuid
        playerId.length == 16 ? "Bedrock" : "Java",
        playerName,
        playerId,
        action,
        length ? fromMillis(length) : null,
        reason
      );

      const newCase = await McCase.create({
        memberId: member.id,
        moderatorId: moderator.id,
        action,
        length,
        reason,
        notebookMsgId: notebookMsg.id,
      });

      res.status(201).json(newCase);
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: "Internal Server Error" });
    }
  });

  router.post("/whitelist", async (req: Request, res: Response) => {
    try {
      const { uuid, name } = req.body;

      if (!uuid) {
        return res.status(400).json({ error: "uuid is required" });
      }

      const member = await Member.findOne({
        where: {
          [Op.or]: [{ javaId: uuid }, { bedrockId: uuid }],
        },
      });

      if (member) {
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

        const ban = await McCase.findOne({
          where: {
            memberId: member.id,
            action: "Ban",
          },
          attributes: {
            exclude: ["id", "memberId", "moderatorId", "notebookMsgId"],
          },
          order: [["createdAt", "DESC"]],
          include: [
            {
              model: Member,
              as: "moderator",
              attributes: [
                "javaId",
                "javaUsername",
                "bedrockId",
                "bedrockUsername",
              ],
            },
          ],
        });

        const response: WhitelistResponse = {
          recognized: true,
          spooncraft: member.spooncraft,
        };

        if (ban) {
          response.ban = ban;
        }

        res.status(200).json(response);
      } else {
        res.status(200).json({ recognized: false, spooncraft: false });
      }
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: "Internal Server Error" });
    }
  });

  router.post("/link", async (req: Request, res: Response) => {
    try {
      const { uuid, name, code } = req.body;

      if (!uuid || !name || !code) {
        return res.status(400).json({ error: "All fields are required" });
      }

      if (code.length !== 4) {
        return res.status(400).json({ error: "code must be 4 characters" });
      }

      const isBedrock = uuid.length === 16;

      await McCode.create({
        code,
        username: name,
        javaId: isBedrock ? null : uuid,
        bedrockId: isBedrock ? uuid : null,
      });

      res.status(200).json({ success: true });
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: "Internal Server Error" });
    }
  });

  return router;
};
