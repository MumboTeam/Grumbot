import express from "express";
import { randomBytes } from "crypto";
import config from "../../config.js";
import discordUser from "../../services/discordUser.js";
import db from "../../models/index.js";
import { encrypt, decrypt } from "../../utils/crypto.js";
import { logger } from "../../utils/logger.js";

const router = express.Router();

router.get("/", async (req, res) => {
  if (req.cookies.session_id) {
    const session = await db.Session.findByPk(req.cookies.session_id);
    if (session && session.expiresAt > new Date()) {
      return res.redirect("/");
    }
  }

  const state = randomBytes(16).toString("hex");
  res.cookie("oauth_state", state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    maxAge: 1000 * 60 * 5, // 5 minutes
  });

  res.redirect(
    `${config.secrets.discordApiUrl}/oauth2/authorize?response_type=code&client_id=${config.secrets.clientId}&scope=identify%20guilds&redirect_uri=${config.secrets.discordRedirectUrl}&prompt=none&state=${state}`,
  );
});

router.get("/callback", async (req, res) => {
  if (req.query.code && typeof req.query.code === "string") {
    const { state } = req.query;
    const storedState = req.cookies.oauth_state;

    if (!state || !storedState || state !== storedState) {
      logger.error("State mismatch or missing");
      return res.redirect("/");
    }

    res.clearCookie("oauth_state");

    try {
      // 1. Exchange code for tokens
      const tokenResponse = await fetch(
        `${config.secrets.discordApiUrl}/oauth2/token`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/x-www-form-urlencoded",
            Authorization: `Basic ${Buffer.from(
              `${config.secrets.clientId}:${config.secrets.client_secret}`,
            ).toString("base64")}`,
          },
          body: new URLSearchParams({
            grant_type: "authorization_code",
            code: req.query.code,
            redirect_uri: config.secrets.discordRedirectUrl,
          }),
        },
      );

      const tokens = await tokenResponse.json();

      if (tokens.error) {
        logger.error("Token Exchange Error:", tokens);
        return res.redirect("/");
      }

      // 2. Fetch User Data
      const user = await discordUser.getDiscordUser(tokens.access_token);

      const avatarUrl = user.avatar
        ? `https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.png`
        : undefined;

      // 3. Upsert Member
      await db.Member.upsert({
        id: user.id,
        username: user.username,
        displayname: (user.global_name as string) || user.username,
        avatar: avatarUrl,
      });

      // 4. Limit to 5 sessions per user
      const activeSessions = await db.Session.findAll({
        where: {
          memberId: user.id,
        },
        order: [["updatedAt", "ASC"]], // Oldest first
      });

      if (activeSessions.length >= 5) {
        // Keep the newest 4, so we can add the 5th
        const sessionsToDelete = activeSessions.slice(
          0,
          activeSessions.length - 4,
        );
        await db.Session.destroy({
          where: {
            id: sessionsToDelete.map((s) => s.id),
          },
        });
      }

      // 5. Create Session with Encrypted Tokens
      const session = await db.Session.create({
        accessToken: encrypt(tokens.access_token),
        refreshToken: encrypt(tokens.refresh_token),
        expiresAt: new Date(Date.now() + tokens.expires_in * 1000),
        memberId: user.id,
      });

      // 6. Set Cookie and Redirect
      res.cookie("session_id", session.id, {
        httpOnly: true,
        path: "/",
        maxAge: 60 * 60 * 24 * 30 * 1000, // 30 days
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
      });

      return res.redirect("/");
    } catch (error) {
      logger.error("Auth Callback Error:", error);
      return res.redirect("/");
    }
  } else {
    res.redirect("/");
  }
});

// Joe says we can't treat this like a cult and force people to stay 😔
// He's no fun
router.get("/logout", async (req, res) => {
  const sessionId = req.cookies.session_id;
  res.clearCookie("session_id");

  if (sessionId) {
    const session = await db.Session.findByPk(sessionId);
    if (session) {
      try {
        await fetch(`${config.secrets.discordApiUrl}/oauth2/token/revoke`, {
          method: "POST",
          headers: { "Content-type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams({
            client_id: config.secrets.clientId,
            client_secret: config.secrets.client_secret,
            token: decrypt(session.accessToken),
          }),
        });
      } catch (error) {
        logger.error("Token revocation failed:", error);
      }
      await session.destroy();
    }
  }
  res.redirect("/");
});

export default router;
