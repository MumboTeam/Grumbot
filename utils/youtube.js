const { youtubeCallbackUrl } = require("../secrets.json");

async function subscribe(mode, channelId) {
  const params = new URLSearchParams({
    "hub.mode": mode,
    "hub.topic": `https://www.youtube.com/xml/feeds/videos.xml?channel_id=${channelId}`,
    "hub.callback": youtubeCallbackUrl,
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

async function scheduleSubscription(channelId, leaseExpiry) {
  const delay = leaseExpiry.getTime() - Date.now() - 3600 * 1000;
  if (delay < 0) delay = 0;
  setTimeout(async () => {
    await subscribe("subscribe", channelId);
  }, delay);

  console.log(
    `Scheduled subscription for channel ID ${channelId} at ${new Date(leaseExpiry.getTime() - 3600 * 1000)}`
  );
}

module.exports = { subscribe, scheduleSubscription };
