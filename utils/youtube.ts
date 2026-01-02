import config from "../config/index.js";

/**
 * Sends a subscription or unsubscription request to the PubSubHubbub hub for a specific YouTube channel.
 *
 * @param mode - The action to perform: "subscribe" or "unsubscribe".
 * @param channelId - The YouTube channel ID to subscribe/unsubscribe to.
 * @throws Error if the request to the hub fails.
 */
export async function subscribe(
  mode: "subscribe" | "unsubscribe",
  channelId: string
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
    throw new Error(`Subscription failed: ${response.status} ${text}`);
  }

  console.log(`${mode}d to channel ID ${channelId}`);
}

/**
 * Schedules a subscription renewal for a YouTube channel to occur before the current lease expires.
 * The renewal is scheduled 1 hour before the lease expiry time. If the time is already past or within 1 hour, it runs immediately (0 delay).
 *
 * @param channelId - The YouTube channel ID to renew the subscription for.
 * @param leaseExpiry - The date when the current subscription lease expires.
 */
export async function scheduleSubscription(
  channelId: string,
  leaseExpiry: Date
) {
  let delay = leaseExpiry.getTime() - Date.now() - 3600 * 1000;
  if (delay < 0) delay = 0;
  setTimeout(async () => {
    await subscribe("subscribe", channelId).catch((e) =>
      console.error(`Failed to renew subscription for channel ${channelId}:`, e)
    );
  }, delay);

  console.log(
    `Scheduled subscription for channel ID ${channelId} at ${new Date(
      Date.now() + delay
    )}`
  );
}
