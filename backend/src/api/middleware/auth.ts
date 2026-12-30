import { Request, Response, NextFunction } from "express";
import db from "../../models/index.js";
import discordUser from "../../services/discordUser.js";
import { decrypt, encrypt } from "../../utils/crypto.js";
import { logger } from "../../utils/logger.js";
import { Client } from "discord.js";
import {
  getMemberPermissions,
  type Permission,
} from "../../utils/permissions.js";

const { ApiKey } = db;

export const requireApiKey = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const authHeader = req.headers.authorization;

  if (!authHeader) {
    return res.status(401).json({ error: "Unauthorized: Missing API Key" });
  }

  try {
    const validKey = await ApiKey.findOne({
      where: { key: authHeader },
    });

    if (!validKey) {
      return res.status(401).json({ error: "Unauthorized: Invalid API Key" });
    }

    next();
  } catch (error) {
    logger.error("Auth Error:", error);
    return res.status(500).json({ error: "Internal Server Error" });
  }
};

export const loadSession = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  if (typeof req.cookies?.session_id == "string") {
    try {
      const session = await db.Session.findByPk(req.cookies.session_id);

      if (session) {
        // Check if session is expired
        if (session.expiresAt > new Date()) {
          // Session is valid
          const member = await db.Member.findByPk(session.memberId);
          if (member) {
            req.member = member;
            return next();
          }
        } else {
          // Session is expired, try to refresh
          try {
            const refreshToken = decrypt(session.refreshToken);
            const newTokens =
              await discordUser.refreshAccessToken(refreshToken);

            if (newTokens && newTokens.access_token) {
              // Update Session
              session.accessToken = encrypt(newTokens.access_token);
              session.refreshToken = encrypt(newTokens.refresh_token);
              session.expiresAt = new Date(
                Date.now() + newTokens.expires_in * 1000,
              );
              await session.save();

              // set new cookie
              res.cookie("session_id", session.id, {
                httpOnly: true,
                path: "/",
                maxAge: 60 * 60 * 24 * 30 * 1000, // 30 days
                secure: process.env.NODE_ENV === "production",
                sameSite: "lax",
              });

              const member = await db.Member.findByPk(session.memberId);
              if (member) {
                req.member = member;
                return next();
              }
            }
          } catch (error) {
            logger.error("Failed to refresh token:", error);
            // If refresh fails, fall through to delete session
            await session.destroy();
            res.clearCookie("session_id");
          }
        }
      } else {
        // Session ID in cookie but not in DB
        res.clearCookie("session_id");
      }
    } catch (error) {
      logger.error("Failed to load session", error);
      return res.status(500).json({ error: "Internal Server Error" });
    }
  }
  next();
};

export const requireSession = [
  loadSession,
  (req: Request, res: Response, next: NextFunction) => {
    if (!req.member) {
      return res.status(401).json({ error: "Unauthorized" });
    }
    next();
  },
];

export const requirePermissions = (client: Client, allowed: Permission[]) => [
  ...requireSession,
  (req: Request, res: Response, next: NextFunction) => {
    const perms = getMemberPermissions(client, req.member!.id);
    if (!allowed.some((p) => perms.includes(p))) {
      return res.status(403).json({ error: "Forbidden" });
    }
    next();
  },
];
