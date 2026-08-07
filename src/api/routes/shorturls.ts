import express, { Request, Response, NextFunction } from "express";
import { Client } from "discord.js";
import db from "../../models/index.js";
import { requireSession } from "../middleware/auth.js";
import { getMemberPermissions } from "../../utils/permissions.js";
import { logger } from "../../utils/logger.js";
import { Op } from "sequelize";
import { randomBytes } from "crypto";

const { ShortUrl, Member } = db;
const router = express.Router();

export default (client: Client) => {
  // Are we staff?
  router.use(
    requireSession,
    (req: Request, res: Response, next: NextFunction) => {
      if (!req.member) {
        return res.status(401).json({ error: "Unauthorized" });
      }
      const permissions = getMemberPermissions(client, req.member.id);
      if (
        !permissions.includes("admin") &&
        !permissions.includes("moderator") &&
        !permissions.includes("spooncraft") &&
        !permissions.includes("events")
      ) {
        return res.status(403).json({ error: "Forbidden" });
      }
      next();
    },
  );

  router.get("/", async (req: Request, res: Response) => {
    try {
      const searchQuery = (req.query.searchQuery as string) || "";
      const limit = 100;

      const whereClause = searchQuery
        ? {
            [Op.or]: {
              code: { [Op.substring]: searchQuery },
              url: { [Op.substring]: searchQuery },
            },
          }
        : {};

      const urls = await ShortUrl.findAll({
        where: whereClause,
        include: [
          {
            model: Member,
            as: "creator",
            attributes: ["id", "username", "displayname", "avatar", "color"],
          },
        ],
        order: [["createdAt", "DESC"]],
        limit: limit,
      });

      res.json(urls);
    } catch (error) {
      logger.error("Error fetching short urls:", error);
      res.status(500).json({ error: "Internal Server Error" });
    }
  });

  router.post("/", async (req: Request, res: Response) => {
    try {
      const { code, url } = req.body;
      if (!code || !url) {
        return res.status(400).json({ error: "Code and URL are required" });
      }

      // Check if code exists
      const existing = await ShortUrl.findOne({ where: { code } });
      if (existing) {
        return res.status(409).json({ error: "Code already exists" });
      }

      const newUrl = await ShortUrl.create({
        code,
        url,
        creatorId: req.member!.id,
      });

      res.status(201).json(newUrl);
    } catch (error) {
      logger.error("Error creating short url:", error);
      res.status(500).json({ error: "Internal Server Error" });
    }
  });

  router.put("/:code", async (req: Request, res: Response) => {
    try {
      const { url } = req.body;
      const { code } = req.params;

      if (!url) {
        return res.status(400).json({ error: "URL is required" });
      }

      const shortUrl = await ShortUrl.findOne({ where: { code } });
      if (!shortUrl) {
        return res.status(404).json({ error: "Not found" });
      }

      shortUrl.url = url;
      await shortUrl.save();

      res.json(shortUrl);
    } catch (error) {
      logger.error("Error updating short url:", error);
      res.status(500).json({ error: "Internal Server Error" });
    }
  });

  router.delete("/:code", async (req: Request, res: Response) => {
    try {
      const { code } = req.params;
      const deleted = await ShortUrl.destroy({ where: { code } });

      if (!deleted) {
        return res.status(404).json({ error: "Not found" });
      }

      res.status(204).send();
    } catch (error) {
      logger.error("Error deleting short url:", error);
      res.status(500).json({ error: "Internal Server Error" });
    }
  });

  return router;
};
