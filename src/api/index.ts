import { Client } from "discord.js";
import express from "express";
import path from "path";
import mcRouter from "./routes/mc.js";
import youtubeRouter from "./routes/youtube.js";
import leaderboardRouter from "./routes/leaderboard.js";
import membersRouter from "./routes/members.js";
import authRouter from "./routes/auth.js";
import serverRouter from "./routes/server.js";
import settingsRouter from "./routes/settings.js";
import cookieParser from "cookie-parser";

const app = express();
const port = 8000;
app.use(express.json());
app.use(cookieParser());

export default (client: Client) => {
  app.get("/api", (req, res) => {
    res.status(200).json({ message: "Mumbot API is running!" });
  });
  app.use("/api/mc", mcRouter(client));
  app.use(
    "/api/youtube",
    express.text({ type: "application/atom+xml" }),
    youtubeRouter(client)
  );
  app.use("/api/leaderboard", leaderboardRouter);
  app.use("/api/members", membersRouter(client));
  app.use("/api/auth", authRouter);
  app.use("/api/server", serverRouter(client));
  app.use("/api/settings", settingsRouter(client));

  app.use("/", express.static(path.join(process.cwd(), "web/out")));

  const serverPromise = new Promise<void>((resolve) => {
    app.listen(port, () => {
      console.log(`Webserver listening on port ${port}`);
      resolve();
    });
  });

  return serverPromise;
};
