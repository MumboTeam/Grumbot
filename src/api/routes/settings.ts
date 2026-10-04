import express, { Request, Response } from "express";
import { Client } from "discord.js";
import { requireSession } from "../middleware/auth.js";
import db from "../../models/index.js";
import { XpMultiplierInstance } from "../../models/xpMultiplier.js";
import { getMemberPermissions } from "../../utils/permissions.js";
import xpService from "../../services/xpService.js";
import { logger } from "../../utils/logger.js";

const { XpMultiplier, sequelize } = db;
const router = express.Router();

export default (client: Client) => {
  router.get("/xp/multipliers", async (req: Request, res: Response) => {
    try {
      const multipliers = await XpMultiplier.findAll();

      const payload = {
        global: 1,
        roles: [] as { id: string; value: number }[],
        channels: [] as { id: string; value: number }[],
      };

      multipliers.forEach((m: XpMultiplierInstance) => {
        if (m.type === "global") {
          payload.global = m.value;
        } else if (m.type === "role") {
          payload.roles.push({ id: m.targetId, value: m.value });
        } else if (m.type === "channel") {
          payload.channels.push({ id: m.targetId, value: m.value });
        }
      });

      res.json(payload);
    } catch (error) {
      logger.error("Error fetching XP multipliers:", error);
      res.status(500).json({ error: "Internal Server Error" });
    }
  });

  router.post(
    "/xp/multipliers",
    requireSession,
    async (req: Request, res: Response) => {
      try {
        // Check Admin Permissions
        const perms = getMemberPermissions(client, req.member!.id);
        if (!perms.includes("admin")) {
          return res.status(403).json({ error: "Forbidden" });
        }

        const { global, roles, channels } = req.body;

        // Validation
        if (typeof global !== "number" || global < 0) {
          return res.status(400).json({ error: "Invalid global multiplier" });
        }
        if (!Array.isArray(roles) || !Array.isArray(channels)) {
          return res
            .status(400)
            .json({ error: "Invalid roles or channels format" });
        }

        await sequelize.transaction(async (t) => {
          await XpMultiplier.destroy({ truncate: true, transaction: t });

          await XpMultiplier.create(
            { type: "global", targetId: "global", value: global },
            { transaction: t },
          );

          for (const role of roles) {
            if (typeof role.value === "number" && role.value >= 0) {
              await XpMultiplier.create(
                { type: "role", targetId: role.id, value: role.value },
                { transaction: t },
              );
            }
          }

          for (const channel of channels) {
            if (typeof channel.value === "number" && channel.value >= 0) {
              await XpMultiplier.create(
                { type: "channel", targetId: channel.id, value: channel.value },
                { transaction: t },
              );
            }
          }
        });

        await xpService.refreshCache();

        res.status(200).json({ message: "Settings saved" });
      } catch (error) {
        logger.error("Error saving XP multipliers:", error);
        res.status(500).json({ error: "Internal Server Error" });
      }
    },
  );

  return router;
};
