import { createClient } from "redis";
import config from "../config.js";

const subscriber = createClient({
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

subscriber.on("error", (err) => console.log("Redis Subscriber Error", err));

async function start() {
  await subscriber.connect();
  console.log("Connected to Redis!");

  await subscriber.subscribe("spooncraft:infractions", (message) => {
    console.log("[spooncraft:infractions] Received message:", message);
  });

  await subscriber.subscribe("events:infractions", (message) => {
    console.log("[events:infractions] Received message:", message);
  });

  console.log(
    "Subscribed to 'spooncraft:infractions' and 'events:infractions'",
  );
}

start().catch(console.error);
