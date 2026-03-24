import config from "../config.js";
import db from "../models/index.js";
import { SubscriptionAttributes } from "../models/subscription.js";
import { PollingScheduler } from "../utils/scheduler.js";
import { logger } from "../utils/logger.js";

const POLL_INTERVAL = 24 * 60 * 60 * 1000;
let youtubeScheduler: PollingScheduler<SubscriptionAttributes>;

export function initYoutubeScheduler() {
  youtubeScheduler = new PollingScheduler<SubscriptionAttributes>(
    POLL_INTERVAL,
    async () => await db.Subscription.findAll(),
    (sub) => sub.channelId,
    (sub) => new Date(sub.expiresAt.getTime() - 3600 * 1000), // 1 hour early
    async (sub) => {
      await subscribe("subscribe", sub.channelId).catch((e) =>
        logger.error(
          `Failed to renew subscription for channel ${sub.channelId}:`,
          { e },
        ),
      );
    },
  );
  youtubeScheduler.init();
}

/**
 * Sends a subscription or unsubscription request to the PubSubHubbub hub for a specific YouTube channel.
 *
 * @param mode - The action to perform: "subscribe" or "unsubscribe".
 * @param channelId - The YouTube channel ID to subscribe/unsubscribe to.
 * @throws Error if the request to the hub fails.
 */
export async function subscribe(
  mode: "subscribe" | "unsubscribe",
  channelId: string,
) {
  const params = new URLSearchParams({
    "hub.mode": mode,
    "hub.topic": `https://www.youtube.com/xml/feeds/videos.xml?channel_id=${channelId}`,
    "hub.callback": config.secrets.youtubeCallbackUrl,
    "hub.verify": "async",
  });

  const response = await fetch("https://pubsubhubbub.appspot.com/subscribe", {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: params.toString(),
  });

  if (!response.ok) {
    const text = await response.text();
    const errorMessage = `Failed to ${mode} to channel ${channelId}: ${response.status} ${text}`;
    logger.error(errorMessage);
    throw new Error(errorMessage);
  }

  logger.info(`${mode}d to channel ID ${channelId}`);
}

/**
 * Schedules a subscription renewal for a YouTube channel to occur before the current lease expires.
 * The renewal is scheduled 1 hour before the lease expiry time.
 *
 * @param channelId - The YouTube channel ID to renew the subscription for.
 * @param leaseExpiry - The date when the current subscription lease expires.
 */
export async function scheduleSubscription(
  channelId: string,
  leaseExpiry: Date,
) {
  if (!youtubeScheduler) return;
  youtubeScheduler.schedule({ channelId, expiresAt: leaseExpiry });

  let delay = leaseExpiry.getTime() - Date.now() - 3600 * 1000;
  if (delay < 0) delay = 0;
  logger.info(
    `Received subscription update for channel ID ${channelId}. Now expiring at ${new Date(
      Date.now() + delay,
    )}`,
  );
}
