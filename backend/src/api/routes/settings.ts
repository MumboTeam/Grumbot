import express, { Request, Response } from "express";
import { Client } from "discord.js";
import { requirePermissions } from "../middleware/auth.js";
import db from "../../models/index.js";
import { XpMultiplierInstance } from "../../models/xpMultiplier.js";
import xpService from "../../services/xpService.js";
import { logger } from "../../utils/logger.js";

const { XpMultiplier, sequelize } = db;
const router = express.Router();

const isValidValue = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value) && value >= 0;

const isValidMultiplier = (item: unknown): boolean => {
  const { id, value } = (item ?? {}) as { id?: unknown; value?: unknown };
  return typeof id === "string" && id !== "" && isValidValue(value);
};

export default (client: Client) => {
  router.get(
    "/xp/multipliers",
    requirePermissions(client, ["admin"]),
    async (req: Request, res: Response) => {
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
    },
  );

  router.post(
    "/xp/multipliers",
    requirePermissions(client, ["admin"]),
    async (req: Request, res: Response) => {
      try {
        const { global, roles, channels } = req.body;

        // Validation
        if (!isValidValue(global)) {
          return res.status(400).json({ error: "Invalid global multiplier" });
        }
        if (!Array.isArray(roles) || !Array.isArray(channels)) {
          return res
            .status(400)
            .json({ error: "Invalid roles or channels format" });
        }
        // Saving replaces every multiplier, so reject rather than skip bad ones
        if (![...roles, ...channels].every(isValidMultiplier)) {
          return res
            .status(400)
            .json({ error: "Invalid role or channel multiplier" });
        }

        const seenIds = new Set<string>(["global"]);
        for (const item of [...roles, ...channels]) {
          if (seenIds.has(item.id)) {
            return res
              .status(400)
              .json({ error: "Duplicate or reserved multiplier target ID" });
          }
          seenIds.add(item.id);
        }

        await sequelize.transaction(async (t) => {
          await XpMultiplier.destroy({ where: {}, transaction: t });

          await XpMultiplier.create(
            { type: "global", targetId: "global", value: global },
            { transaction: t },
          );

          for (const role of roles) {
            await XpMultiplier.create(
              { type: "role", targetId: role.id, value: role.value },
              { transaction: t },
            );
          }

          for (const channel of channels) {
            await XpMultiplier.create(
              { type: "channel", targetId: channel.id, value: channel.value },
              { transaction: t },
            );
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
