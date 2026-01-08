import express, { Request, Response } from "express";
import db from "../../models/index.js";
import { levelForXp, xpForLevel } from "../../xp/index.js";
import { MemberInstance } from "../../models/member.js";

const { Member } = db;
const router = express.Router();

router.get("/", async (req: Request, res: Response) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = 100;
    const offset = (page - 1) * limit;

    const members = await Member.findAndCountAll({
      order: [["xp", "DESC"]],
      limit: limit,
      offset: offset,
      attributes: ["username", "displayname", "avatar", "xp", "color"],
      where: {
        // inServer: true,
      },
    });

    // Format the response
    const formattedMembers = members.rows.map((member: MemberInstance, index: number) => {
      const xpValue = Number(member.xp);
      const level = levelForXp(xpValue);
      const currentLevelXp = xpForLevel(level);
      const nextLevelXp = xpForLevel(level + 1);
      const xpNeeded = nextLevelXp - currentLevelXp;
      const xpProgress = xpValue - currentLevelXp;
      const percent = (xpProgress / xpNeeded) * 100;

      return {
        rank: offset + index + 1,
        username: member.username,
        displayname: member.displayname || member.username,
        avatar: member.avatar,
        xp: xpValue,
        level: level,
        xpProgress: xpProgress,
        xpNeeded: xpNeeded,
        progressPercent: percent,
        color: `#${(member.color || 0x333333).toString(16).padStart(6, "0")}`,
      };
    });

    res.json({
      page: page,
      totalPages: Math.ceil(members.count / limit),
      totalMembers: members.count,
      members: formattedMembers,
    });
  } catch (error) {
    console.error("Error fetching leaderboard:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
});

export default router;
