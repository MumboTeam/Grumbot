import express, { Request, Response } from "express";
import { parseStringPromise } from "xml2js";
import { ChannelType, Client, NewsChannel, TextChannel } from "discord.js";
import config from "../../config.js";
import db from "../../models/index.js";
import {
  hasPendingRequest,
  rejectPendingRequest,
  resolvePendingRequest,
  scheduleSubscription,
  verifyHubSignature,
} from "../../services/youtube.js";
import formatPlaceholders from "../../utils/formatPlaceholders.js";
import { logger } from "../../utils/logger.js";

const { Subscription } = db;
const router = express.Router();
const receivedLinks: string[] = [];

function channelIdFromTopic(topic: unknown): string | null {
  if (typeof topic !== "string" || !topic) {
    return null;
  }

  try {
    return new URL(topic).searchParams.get("channel_id") || null;
  } catch {
    return null;
  }
}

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
  router.get("/callback", async (req: Request, res: Response) => {
    const mode = req.query["hub.mode"];
    const challenge = req.query["hub.challenge"];

    if (mode === "denied") {
      const reason =
        typeof req.query["hub.reason"] === "string" && req.query["hub.reason"]
          ? req.query["hub.reason"]
          : "unknown reason";
      logger.warn(
        `Subscription denied for ${req.query["hub.topic"]}: ${reason}`,
      );
      const channelId = channelIdFromTopic(req.query["hub.topic"]);
      if (channelId) {
        rejectPendingRequest(channelId, reason);
      }
      return res.sendStatus(200);
    }

    if (mode !== "subscribe" && mode !== "unsubscribe") {
      logger.warn(`Rejected YouTube callback with invalid hub.mode: ${mode}`);
      return res.sendStatus(404);
    }

    if (typeof challenge !== "string" || challenge.length === 0) {
      return res.sendStatus(400);
    }

    const channelId = channelIdFromTopic(req.query["hub.topic"]);
    if (!channelId) {
      logger.warn(
        `Rejected YouTube ${mode} verification with invalid hub.topic`,
      );
      return res.sendStatus(404);
    }

    if (!hasPendingRequest(mode, channelId)) {
      logger.warn(
        `Rejected unexpected YouTube ${mode} verification for channel ${channelId}`,
      );
      return res.sendStatus(404);
    }

    if (mode === "subscribe") {
      const leaseSeconds = Number.parseInt(
        String(req.query["hub.lease_seconds"] ?? ""),
        10,
      );
      if (!Number.isFinite(leaseSeconds) || leaseSeconds <= 0) {
        return res.sendStatus(400);
      }

      try {
        await saveSubscription(channelId, leaseSeconds);
      } catch (err) {
        logger.error(
          `Error saving YouTube subscription for ${channelId}:`,
          err,
        );
        return res.sendStatus(500);
      }
    }

    resolvePendingRequest(mode, channelId);
    logger.info(
      `Accepted YouTube ${mode} verification for channel ${channelId}`,
    );
    return res.status(200).type("text/plain").send(challenge);
  });

  router.post("/callback", async (req: Request, res: Response) => {
    if (!Buffer.isBuffer(req.body)) {
      logger.warn("Rejected YouTube notification with unsupported body type");
      return res.sendStatus(415);
    }

    if (!verifyHubSignature(req.body, req.get("X-Hub-Signature"))) {
      logger.warn("Rejected YouTube notification with invalid signature");
      return res.sendStatus(403);
    }

    logger.info("Processing YouTube notification...");
    try {
      const result = await parseStringPromise(req.body.toString("utf8"), {
        explicitArray: false,
      });

      const entry = result?.feed?.entry;
      const link = entry?.link?.$?.href;
      const channelName = entry?.author?.name;
      const channelId = entry?.["yt:channelId"];

      if (!link) {
        logger.info("Skipping non-upload event");
        return res.sendStatus(204);
      }

      if (typeof channelId === "string" && channelId.length > 0) {
        const sub = await Subscription.findByPk(channelId);
        if (!sub) {
          logger.warn(
            `Ignoring YouTube notification for unsubscribed channel ${channelId}`,
          );
          return res.sendStatus(204);
        }
      }

      if (receivedLinks.includes(link)) {
        logger.info(`Skipping duplicate event for ${entry.title}`);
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
