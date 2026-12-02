import express, { Request, Response } from "express";
import { parseStringPromise } from "xml2js";
import { ChannelType, Client, NewsChannel, TextChannel } from "discord.js";
import config from "../../config.js";
import db from "../../models/index.js";
import { scheduleSubscription } from "../../services/youtube.js";
import formatPlaceholders from "../../utils/formatPlaceholders.js";
import { logger } from "../../utils/logger.js";

const { Subscription } = db;
const router = express.Router();
const receivedLinks: string[] = [];

async function saveSubscription(channelId: string, leaseSeconds: number) {
  const expiresAt = new Date(Date.now() + leaseSeconds * 1000);
  const sub = await Subscription.findByPk(channelId);
  if (sub) {
    sub.expiresAt = expiresAt;
    await sub.save();
  } else {
    await Subscription.create({ channelId, expiresAt });
  }
  logger.info(`Saved subscription for ${channelId}, expires at ${expiresAt}`);

  scheduleSubscription(channelId, expiresAt);
}

export default (client: Client) => {
  // Verification challenge
  router.get("/callback", async (req: Request, res: Response) => {
    const challenge = req.query["hub.challenge"] as string;
    const mode = req.query["hub.mode"] as string;

    if (mode == "subscribe") {
      const topic = new URL(
        decodeURIComponent(req.query["hub.topic"] as string),
      );
      const channelId = topic.searchParams.get("channel_id");
      if (channelId) {
        saveSubscription(
          channelId,
          parseInt(req.query["hub.lease_seconds"] as string),
        );
      }
    }

    if (challenge) {
      logger.info("YouTube verification challenge received.");
      return res.status(200).send(challenge);
    }
    res.status(200);
  });

  // Notification handler
  router.post("/callback", async (req: Request, res: Response) => {
    logger.info("Processing YouTube notification...");
    try {
      const result = await parseStringPromise(req.body, {
        explicitArray: false,
      });

      const entry = result.feed.entry;
      const link = entry?.link?.$?.href;
      const channelName = entry?.author?.name;

      if (!link) {
        logger.info("Skipping non-upload event");
        return res.sendStatus(204);
      }

      if (receivedLinks.includes(link)) {
        logger.info(`Skipping duplicate upload for ${entry.title}`);
        return res.sendStatus(204);
      }

      receivedLinks.push(link);

      const channel = (await client.channels.fetch(
        config.youtube.videoAlertChannelId,
      )) as TextChannel | NewsChannel;
      const message = await channel.send(
        formatPlaceholders(config.youtube.videoAnnouncementMessage, {
          ping:
            config.youtube.videoPingRole != ""
              ? `<@&${config.youtube.videoPingRole}>`
              : "",
          channel: channelName,
          link: link,
        }),
      );

      if (channel.type === ChannelType.GuildAnnouncement) {
        await message.crosspost();
      }

      res.sendStatus(200);
    } catch (err) {
      logger.error("Error parsing XML:", err);
      res.sendStatus(500);
    }
  });

  return router;
};
