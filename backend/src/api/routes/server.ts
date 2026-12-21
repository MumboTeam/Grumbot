import express, { Request, Response } from "express";
import { Client, Role, ChannelType } from "discord.js";
import config from "../../config.js";
import { logger } from "../../utils/logger.js";
import { requirePermissions } from "../middleware/auth.js";

const router = express.Router();

export interface ServerRole {
  id: string;
  name: string;
  color: `#${string}`;
  icon: string | null;
}

export interface ServerChannel {
  id: string;
  name: string;
  type: // This is just what it says it returns, sobeit
    | ChannelType.GuildText
    | ChannelType.GuildVoice
    | ChannelType.GuildAnnouncement
    | ChannelType.AnnouncementThread
    | ChannelType.PublicThread
    | ChannelType.PrivateThread
    | ChannelType.GuildStageVoice;
  parentId: string | null;
}

export default (client: Client) => {
  router.get(
    "/roles",
    requirePermissions(client, ["admin"]),
    async (req: Request, res: Response) => {
      try {
        const guild = client.guilds.cache.get(config.guildId);
        if (!guild) {
          return res.status(404).json({ error: "Guild not found" });
        }

        await guild.roles.fetch();

        const roles = guild.roles.cache
          .filter((role: Role) => role.name !== "@everyone" && !role.managed)
          .sort((a, b) => b.position - a.position)
          .map((role: Role) => ({
            id: role.id,
            name: role.name,
            color: role.hexColor,
            icon: role.iconURL(),
          }));

        res.json(roles);
      } catch (error) {
        logger.error("Error fetching roles:", error);
        res.status(500).json({ error: "Internal Server Error" });
      }
    },
  );

  router.get(
    "/channels",
    requirePermissions(client, ["admin"]),
    async (req: Request, res: Response) => {
      try {
        const guild = client.guilds.cache.get(config.guildId);
        if (!guild) {
          return res.status(404).json({ error: "Guild not found" });
        }

        await guild.channels.fetch();

        const channels = guild.channels.cache
          .filter((channel) => channel.isSendable())
          .map((channel) => ({
            id: channel.id,
            name: channel.name,
            type: channel.type,
            parentId: channel.parentId,
          }));

        res.json(channels);
      } catch (error) {
        logger.error("Error fetching channels:", error);
        res.status(500).json({ error: "Internal Server Error" });
      }
    },
  );

  return router;
};
