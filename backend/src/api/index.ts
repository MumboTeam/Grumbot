import { Client } from "discord.js";
import express from "express";
import path from "path";
import fs from "fs";
import mcRouter from "./routes/mc.js";
import youtubeRouter from "./routes/youtube.js";
import leaderboardRouter from "./routes/leaderboard.js";
import membersRouter from "./routes/members.js";
import authRouter from "./routes/auth.js";
import serverRouter from "./routes/server.js";
import settingsRouter from "./routes/settings.js";
import statsRouter from "./routes/stats.js";
import shortUrlsRouter from "./routes/shorturls.js";
import cookieParser from "cookie-parser";
import { logger } from "../utils/logger.js";
import { ROOT_DIR } from "../utils/paths.js";
import db from "../models/index.js";

const app = express();
const port = 8000;
app.use(express.json());
app.use(cookieParser());

export default (client: Client) => {
  app.get("/api", (req, res) => {
    res.status(200).json({ message: "Grumbot API is running!" });
  });
  app.use("/api/mc", mcRouter(client));
  app.use(
    "/api/youtube",
    express.text({ type: "application/atom+xml" }),
    youtubeRouter(client),
  );
  app.use("/api/leaderboard", leaderboardRouter);
  app.use("/api/members", membersRouter(client));
  app.use("/api/auth", authRouter);
  app.use("/api/server", serverRouter(client));
  app.use("/api/settings", settingsRouter(client));
  app.use("/api/stats", statsRouter);
  app.use("/api/shorturls", shortUrlsRouter(client));

  // link shortener redirect
  app.get("/link/:code", async (req, res, next) => {
    try {
      const shortUrl = await db.ShortUrl.findOne({
        where: { code: req.params.code },
      });
      if (shortUrl) {
        shortUrl.clicks += 1;
        await shortUrl.save();
        return res.redirect(302, shortUrl.url);
      }
      return next();
    } catch (error) {
      logger.error("Error in shorturl redirect:", error);
      return next();
    }
  });

  // liveatlas
  const liveatlasDir = path.join(ROOT_DIR, "liveatlas");
  app.get("/liveatlas/*path", (req, res, next) => {
    const requestedPath = path.join(
      liveatlasDir,
      req.path.replace("/liveatlas/", ""),
    );

    if (fs.existsSync(requestedPath) && fs.statSync(requestedPath).isFile()) {
      return next();
    }

    return res.sendFile(path.join(liveatlasDir, "index.html"));
  });
  app.use(
    "/liveatlas",
    express.static(liveatlasDir, {
      redirect: false,
      extensions: ["html", "htm"],
    }),
  );

  const uploadsDir = path.join(ROOT_DIR, "uploads");
  app.use(
    "/uploads",
    express.static(uploadsDir, {
      redirect: false,
    }),
  );

  const serverPromise = new Promise<void>((resolve) => {
    app.listen(port, () => {
      logger.info(`Webserver listening on port ${port}`);
      resolve();
    });
  });

  return serverPromise;
};
