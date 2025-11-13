const router = require("express").Router();
const { youtubeCallbackUrl } = require("../secrets.json");
const { parseStringPromise } = require("xml2js");
const { videoAlertChannelId } = require("../config.json");
const { EmbedBuilder } = require("@discordjs/builders");

module.exports = (client) => {
  // Verification challenge
  router.get("/callback", async (req, res) => {
    const challenge = req.query["hub.challenge"];
    console.log(req);
    if (challenge) {
      console.log("YouTube verification challenge received.");
      return res.status(200).send(challenge);
    }
    res.status(200);
  });

  // Notification handler
  router.post("/callback", async (req, res) => {
    try {
      console.log(client);
      const xml = req.body;
      const result = await parseStringPromise(xml, { explicitArray: false });

      console.log(result);

      const entry = result.feed.entry;
      console.log(entry);
      console.log(entry?.link);
      const link = entry?.link?.$?.href;
      console.log(link);
      const channelName = entry?.author?.name;
      console.log(entry?.author);
      console.log(channelName);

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

      const channel = await client.channels.fetch(videoAlertChannelId);
      channel.send(
        `@no one ${channelName} just posted a new video, go check it out! ${link}`
      );

      res.sendStatus(200);
    } catch (err) {
      console.error("Error parsing XML:", err);
      res.sendStatus(500);
    }
  });

  return router;
};
