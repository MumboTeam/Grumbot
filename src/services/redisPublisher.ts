import { createClient } from "redis";
import config from "../config.js";
import { logger } from "../utils/logger.js";

const publisher = createClient({
  socket: {
    host: config.secrets.redisHost,
    port: config.secrets.redisPort,
    ...(config.secrets.redisTls && {
      tls: true,
      rejectUnauthorized: true,
      servername: config.secrets.redisServername,
    }),
  },
  username: config.secrets.redisUser,
  password: config.secrets.redisPassword,
});

publisher.on("error", (err) => logger.error("Redis Client Error", { err }));

publisher.connect().catch((err) => {
  logger.error("Failed to connect to Redis", { err });
});

export interface InfractionPayload {
  targetUuid: string;
  targetName: string;
  moderatorName: string;
  action: "warn" | "mute" | "unmute" | "ban" | "unban";
  reason: string;
  duration?: number;
  timestamp: number;
}

export async function publishInfraction(
  channel: string,
  payload: InfractionPayload,
) {
  try {
    const message = JSON.stringify(payload);
    await publisher.publish(channel, message);
  } catch (err) {
    logger.error(`Failed to publish infraction to channel ${channel}`, { err });
    throw err;
  }
}
