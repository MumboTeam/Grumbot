import express from "express";
import config from "../../config.js";
import discordUser from "../../services/discordUser.js";
import db from "../../models/index.js";
import { encrypt } from "../../utils/crypto.js";

const router = express.Router();

router.get("/", async (req, res) => {
  if (req.cookies.session_id) {
    const session = await db.Session.findByPk(req.cookies.session_id);
    if (session && session.expiresAt > new Date()) {
      return res.redirect("/user");
    }
  }

  res.redirect(
    `${config.secrets.discordApiUrl}/oauth2/authorize?response_type=code&client_id=${config.secrets.clientId}&scope=identify%20guilds&redirect_uri=${config.secrets.discordRedirectUrl}&prompt=none`
  );
});

router.get("/callback", async (req, res) => {
  if (req.query.code && typeof req.query.code === "string") {
    try {
      // 1. Exchange code for tokens
      const tokenResponse = await fetch(
        `${config.secrets.discordApiUrl}/oauth2/token`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/x-www-form-urlencoded",
            Authorization: `Basic ${Buffer.from(
              `${config.secrets.clientId}:${config.secrets.client_secret}`
            ).toString("base64")}`,
          },
          body: new URLSearchParams({
            grant_type: "authorization_code",
            code: req.query.code,
            redirect_uri: config.secrets.discordRedirectUrl,
          }),
        }
      );

      const tokens = await tokenResponse.json();

      if (tokens.error) {
        console.error("Token Exchange Error:", tokens);
        return res.redirect("/");
      }

      // 2. Fetch User Data
      const user = await discordUser.getDiscordUser(tokens.access_token);

      const avatarUrl = user.avatar
        ? `https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.png`
        : undefined;

      // 3. Upsert Member
      const [member] = await db.Member.upsert({
        id: user.id,
        username: user.username,
        displayname: (user.global_name as string) || user.username,
        avatar: avatarUrl,
      });

      // 4. Create Session with Encrypted Tokens
      const session = await db.Session.create({
        accessToken: encrypt(tokens.access_token),
        refreshToken: encrypt(tokens.refresh_token),
        expiresAt: new Date(Date.now() + tokens.expires_in * 1000),
        memberId: user.id,
      });

      // 5. Set Cookie and Redirect
      res.cookie("session_id", session.id, {
        httpOnly: true,
        path: "/",
        maxAge: 60 * 60 * 24 * 30 * 1000, // 30 days
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
      });

      return res.redirect("/user");
    } catch (error) {
      console.error("Auth Callback Error:", error);
      return res.redirect("/");
    }
  } else {
    res.send("No code provided");
  }
});

export default router;
