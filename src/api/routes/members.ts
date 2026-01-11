import express, { Request, Response } from "express";
import db from "../../models/index.js";
import { MemberInstance } from "../../models/member.js";
import { requireSession } from "../middleware/auth.js";
import { Op } from "sequelize";

const { Member } = db;
const router = express.Router();

export interface MemberInfo {
  id: string;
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

router.get("/me", requireSession, (req: Request, res: Response) => {
  const member = req.member!;
  const data: MemberInfo = {
    id: member.id,
    username: member.username,
    displayname: member.displayname || member.username,
    avatar: member.avatar || "https://cdn.discordapp.com/embed/avatars/0.png",
    color: `#${(member.color || 0x333333).toString(16).padStart(6, "0")}`,
  };

  res.json(data);
});

router.get("/", async (req: Request, res: Response) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const searchQuery = (req.query.searchQuery as string) || "";
    const limit = 100;
    const offset = (page - 1) * limit;

    const members = await Member.findAndCountAll({
      limit: limit,
      offset: offset,
      attributes: ["id", "username", "displayname", "avatar", "color"],
      where:
        searchQuery === ""
          ? {
              // inServer: true,
            }
          : {
              [Op.or]: {
                username: {
                  [Op.substring]: searchQuery,
                },
                displayname: {
                  [Op.substring]: searchQuery,
                },
                id: searchQuery,
              },
              // inServer: true,
            },
    });

    // Format the response
    const formattedMembers = members.rows.map(
      (member: MemberInstance): MemberInfo => {
        return {
          id: member.id,
          username: member.username,
          displayname: member.displayname || member.username,
          avatar:
            member.avatar || "https://cdn.discordapp.com/embed/avatars/0.png",
          color: `#${(member.color || 0x333333).toString(16).padStart(6, "0")}`,
        };
      }
    );

    const data: MemberListResponse = {
      page: page,
      totalPages: Math.ceil(members.count / limit),
      totalMembers: members.count,
      members: formattedMembers,
    };

    res.json(data);
  } catch (error) {
    console.error("Error fetching leaderboard:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
});
router.get("/member", async (req: Request, res: Response) => {
  try {
    const id = req.query.id as string;

    const member = await Member.findOne({
      attributes: ["id", "username", "displayname", "avatar", "color"],
      where: {
        id: id,
      },
    });

    if (member) {
      const data: MemberInfo = {
        id: member.id,
        username: member.username,
        displayname: member.displayname || member.username,
        avatar:
          member.avatar || "https://cdn.discordapp.com/embed/avatars/0.png",
        color: `#${(member.color || 0x333333).toString(16).padStart(6, "0")}`,
      };

      res.json(data);
    } else {
      res.status(404).send("Member not found");
    }
  } catch (error) {
    console.error("Error fetching member:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
});

export default router;
