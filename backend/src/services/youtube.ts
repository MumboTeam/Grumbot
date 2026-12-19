import crypto from "node:crypto";
import config from "../config.js";
import db from "../models/index.js";
import { SubscriptionAttributes } from "../models/subscription.js";
import { PollingScheduler } from "../utils/scheduler.js";
import { logger } from "../utils/logger.js";

const POLL_INTERVAL = 24 * 60 * 60 * 1000;
const RECOGNIZED_ALGORITHM_NAMES = new Set([
  "sha1",
  "sha256",
  "sha384",
  "sha512",
]); // https://www.w3.org/TR/websub/#recognized-algorithm-names

type SubscriptionMode = "subscribe" | "unsubscribe";

interface PendingRequest {
  resolve: () => void;
  reject: (error: Error) => void;
  timeout: NodeJS.Timeout;
}

const pendingRequests = new Map<string, PendingRequest>();
let youtubeScheduler: PollingScheduler<SubscriptionAttributes>;

function pendingKey(mode: SubscriptionMode, channelId: string): string {
  return `${mode}:${channelId}`;
}

export function hasPendingRequest(
  mode: SubscriptionMode,
  channelId: string,
): boolean {
  return pendingRequests.has(pendingKey(mode, channelId));
}

export function resolvePendingRequest(
  mode: SubscriptionMode,
  channelId: string,
): void {
  const key = pendingKey(mode, channelId);
  const pending = pendingRequests.get(key);
  if (!pending) {
    return;
  }
  clearTimeout(pending.timeout);
  pendingRequests.delete(key);
  pending.resolve();
}

export function rejectPendingRequest(channelId: string, reason: string): void {
  const key = pendingKey("subscribe", channelId); // denied is only used for subscription requests
  const pending = pendingRequests.get(key);
  if (!pending) {
    return;
  }
  clearTimeout(pending.timeout);
  pendingRequests.delete(key);
  pending.reject(
    new Error(`Hub denied subscription for channel ${channelId}: ${reason}`),
  );
}

export function verifyHubSignature(
  rawBody: Buffer,
  signatureHeader: string | undefined,
): boolean {
  if (!signatureHeader) {
    return false;
  }

  const parts = signatureHeader.split("=");
  if (parts.length != 2) {
    return false;
  }
  const alg = parts[0].toLowerCase();
  const hex = parts[1];
  if (!RECOGNIZED_ALGORITHM_NAMES.has(alg)) {
    return false;
  }

  const provided = Buffer.from(hex.toLowerCase());
  const expected = Buffer.from(
    crypto
      .createHmac(alg, config.secrets.youtubeHubSecret)
      .update(rawBody)
      .digest("hex"),
  );
  if (expected.length != provided.length) {
    return false;
  }

  return crypto.timingSafeEqual(provided, expected);
}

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
          e,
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
export async function subscribe(mode: SubscriptionMode, channelId: string) {
  const params = new URLSearchParams({
    "hub.mode": mode,
    "hub.topic": `https://www.youtube.com/xml/feeds/videos.xml?channel_id=${channelId}`,
    "hub.callback": config.secrets.youtubeCallbackUrl,
    "hub.verify": "async",
  });

  if (mode === "subscribe") {
    params.set("hub.secret", config.secrets.youtubeHubSecret);
  }

  const key = pendingKey(mode, channelId);
  const existing = pendingRequests.get(key);
  if (existing) {
    clearTimeout(existing.timeout);
    pendingRequests.delete(key);
    existing.reject(
      new Error(`There was a newer ${mode} request for channel ${channelId}`),
    );
  }

  let pending!: PendingRequest;
  const verificationPromise = new Promise<void>((resolve, reject) => {
    const timeout = setTimeout(() => {
      if (pendingRequests.get(key) === pending) {
        pendingRequests.delete(key);
      }
      reject(
        new Error(
          `Timed out waiting for YouTube ${mode} verification for channel ${channelId}`,
        ),
      );
    }, 30000);

    pending = { resolve, reject, timeout };
    pendingRequests.set(key, pending);
  });

  let response: Response;
  try {
    response = await fetch("https://pubsubhubbub.appspot.com/subscribe", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: params.toString(),
    });
  } catch (error) {
    if (pendingRequests.get(key) === pending) {
      clearTimeout(pending.timeout);
      pendingRequests.delete(key);
    }
    throw error;
  }

  if (!response.ok) {
    if (pendingRequests.get(key) === pending) {
      clearTimeout(pending.timeout);
      pendingRequests.delete(key);
    }
    const text = await response.text();
    const errorMessage = `Failed to ${mode} to channel ${channelId}: ${response.status} ${text}`;
    logger.error(errorMessage);
    throw new Error(errorMessage);
  }

  await verificationPromise;

  if (mode === "unsubscribe") {
    youtubeScheduler?.cancel(channelId);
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
