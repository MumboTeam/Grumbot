import express, { Request, Response } from "express";
import db from "../../models/index.js";
import { MemberInstance } from "../../models/member.js";

const { Member } = db;
const router = express.Router();

export interface MemberInfo {
  username: string;
  displayname: string;
  avatar: string;
  color: string;
}

export interface MemberListResponse {
  page: number;
  totalPages: number;
  totalMembers: number;
  members: MemberInfo[];
}

router.get("/", async (req: Request, res: Response) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = 100;
    const offset = (page - 1) * limit;

    const members = await Member.findAndCountAll({
      limit: limit,
      offset: offset,
      attributes: ["username", "displayname", "avatar", "color"],
      where: {
        // inServer: true,
      },
    });

    // Format the response
    const formattedMembers = members.rows.map((member: MemberInstance): MemberInfo => {
      return {
        username: member.username,
        displayname: member.displayname || member.username,
        avatar: member.avatar || "https://cdn.discordapp.com/embed/avatars/0.png",
        color: `#${(member.color || 0x333333).toString(16).padStart(6, "0")}`,
      };
    });

    const data: MemberListResponse = {
      page: page,
      totalPages: Math.ceil(members.count / limit),
      totalMembers: members.count,
      members: formattedMembers,
    }

    res.json(data);
  } catch (error) {
    console.error("Error fetching leaderboard:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
});

export default router;
