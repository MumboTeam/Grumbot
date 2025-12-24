const router = require("express").Router();
const config = require("../config");
const { parseStringPromise } = require("xml2js");
const { Subscription } = require("../models");
const { scheduleSubscription } = require("../utils/youtube");
const formatPlaceholders = require("../utils/formatPlaceholders");

async function saveSubscription(channelId, leaseSeconds) {
  const expiresAt = new Date(Date.now() + leaseSeconds * 1000);
  await Subscription.upsert({ channelId, expiresAt });
  console.log(`Saved subscription for ${channelId}, expires at ${expiresAt}`);

  scheduleSubscription(channelId, expiresAt);
}

module.exports = (client) => {
  // Verification challenge
  router.get("/callback", async (req, res) => {
    const challenge = req.query["hub.challenge"];
    const mode = req.query["hub.mode"];

    if (mode == "subscribe") {
      const topic = new URL(decodeURIComponent(req.query["hub.topic"]));
      const channelId = topic.searchParams.get("channel_id");
      saveSubscription(channelId, req.query["hub.lease_seconds"]);
    }

    if (challenge) {
      console.log("YouTube verification challenge received.");
      return res.status(200).send(challenge);
    }
    res.status(200);
  });

  // Notification handler
  router.post("/callback", async (req, res) => {
    try {
      const result = await parseStringPromise(req.body, {
        explicitArray: false,
      });

      const entry = result.feed.entry;
      const link = entry?.link?.$?.href;
      const channelName = entry?.author?.name;

      if (!link) {
        console.log("Skipping non-upload event");
        return res.sendStatus(204);
      }

      const published = new Date(entry.published);
      const updated = new Date(entry.updated);
      const timeDiff = Math.abs(updated - published);
      const isNewUpload = timeDiff < 5 * 60 * 1000;

      if (!isNewUpload) {
        console.log(
          `Skipping metadata update for ${entry.title} (updated ${Math.round(
            timeDiff / 1000
          )}s later)`
        );
        return res.sendStatus(204);
      }

      const channel = await client.channels.fetch(
        config.youtube.videoAlertChannelId
      );
      channel.send(
        formatPlaceholders(config.youtube.videoAnnouncementMessage, {
          ping:
            config.youtube.videoPingRole != ""
              ? `<@&${config.youtube.videoPingRole}>`
              : "",
          channel: channelName,
          link: link,
        })
      );

      res.sendStatus(200);
    } catch (err) {
      console.error("Error parsing XML:", err);
      res.sendStatus(500);
    }
  });

  return router;
};
