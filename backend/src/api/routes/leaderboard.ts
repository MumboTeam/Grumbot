import express, { Request, Response } from "express";
import db from "../../models/index.js";
import { levelForXp, xpForLevel } from "../../xp/index.js";
import { MemberInstance } from "../../models/member.js";
import { logger } from "../../utils/logger.js";

const { Member } = db;
const router = express.Router();

export interface LeaderboardMember {
  id: string;
  rank: number;
  username: string;
  displayname: string;
  avatar: string;
  xp: number;
  level: number;
  xpProgress: number;
  xpNeeded: number;
  progressPercent: number;
  color: string;
}

export interface LeaderboardResponse {
  page: number;
  totalPages: number;
  totalMembers: number;
  members: LeaderboardMember[];
}

router.get("/", async (req: Request, res: Response) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = 100;
    const offset = (page - 1) * limit;

    const members = await Member.findAndCountAll({
      order: [["xp", "DESC"]],
      limit: limit,
      offset: offset,
      attributes: ["id", "username", "displayname", "avatar", "xp", "color"],
      where: {
        inServer: true,
      },
    });

    // Format the response
    const formattedMembers = members.rows.map(
      (member: MemberInstance, index: number): LeaderboardMember => {
        const xpValue = Number(member.xp);
        const level = levelForXp(xpValue);
        const currentLevelXp = xpForLevel(level);
        const nextLevelXp = xpForLevel(level + 1);
        const xpNeeded = nextLevelXp - currentLevelXp;
        const xpProgress = xpValue - currentLevelXp;
        const percent = (xpProgress / xpNeeded) * 100;

        return {
          id: member.id,
          rank: offset + index + 1,
          username: member.username,
          displayname: member.displayname || member.username,
          avatar:
            member.avatar || "https://cdn.discordapp.com/embed/avatars/0.png",
          xp: xpValue,
          level: level,
          xpProgress: xpProgress,
          xpNeeded: xpNeeded,
          progressPercent: percent,
          color: `#${(member.color || 0x333333).toString(16).padStart(6, "0")}`,
        };
      },
    );

    const data: LeaderboardResponse = {
      page: page,
      totalPages: Math.ceil(members.count / limit),
      totalMembers: members.count,
      members: formattedMembers,
    };

    res.json(data);
  } catch (error) {
    logger.error("Error fetching leaderboard:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
});

export default router;
