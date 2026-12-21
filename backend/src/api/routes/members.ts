import express, { Request, Response } from "express";
import { Client, RoleColors } from "discord.js";
import db from "../../models/index.js";
import { MemberInstance } from "../../models/member.js";
import { requireSession, loadSession } from "../middleware/auth.js";
import {
  getMemberPermissions,
  type Permission,
} from "../../utils/permissions.js";
import { Op, WhereOptions } from "sequelize";
import config from "../../config.js";
import { levelForXp, xpForLevel } from "../../xp/index.js";
import { CaseAttributes, CaseInstance } from "../../models/case.js";
import { logger } from "../../utils/logger.js";

const { Member, Case } = db;
const router = express.Router();

export interface MemberInfo {
  id: string;
  username: string;
  displayname: string;
  avatar: string;
  color: string;
  roles?: {
    id: string;
    name: string;
    colors: RoleColors;
    icon: string | null;
  }[];
  level?: number;
  javaId?: string | null;
  javaUsername?: string | null;
  bedrockId?: string | null;
  bedrockUsername?: string | null;
  infractions?: CaseInstance[];
  permissions?: Permission[];
}

export interface MemberListResponse {
  page: number;
  totalPages: number;
  totalMembers: number;
  members: MemberInfo[];
}

export default (client: Client) => {
  router.get("/me", requireSession, (req: Request, res: Response) => {
    const member = req.member!;
    const data: MemberInfo = {
      id: member.id,
      username: member.username,
      displayname: member.displayname || member.username,
      avatar: member.avatar || "https://cdn.discordapp.com/embed/avatars/0.png",
      color: `#${(member.color || 0x333333).toString(16).padStart(6, "0")}`,
      permissions: [],
    };

    data.permissions = getMemberPermissions(client, member.id);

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
                inServer: true,
                xp: {
                  [Op.gte]: xpForLevel(5),
                },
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
                inServer: true,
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
            color: `#${(member.color || 0x333333)
              .toString(16)
              .padStart(6, "0")}`,
          };
        },
      );

      const data: MemberListResponse = {
        page: page,
        totalPages: Math.ceil(members.count / limit),
        totalMembers: members.count,
        members: formattedMembers,
      };

      res.json(data);
    } catch (error) {
      logger.error("Error fetching members:", error);
      res.status(500).json({ error: "Internal Server Error" });
    }
  });

  router.get("/spooncraft", async (req: Request, res: Response) => {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const searchQuery = (req.query.searchQuery as string) || "";
      const limit = 100;
      const offset = (page - 1) * limit;

      const members = await Member.findAndCountAll({
        limit: limit,
        offset: offset,
        attributes: [
          "id",
          "username",
          "displayname",
          "avatar",
          "color",
          "javaId",
          "javaUsername",
          "bedrockId",
          "bedrockUsername",
        ],
        where:
          searchQuery === ""
            ? {
                inServer: true,
                spooncraft: true,
              }
            : {
                [Op.or]: {
                  username: { [Op.substring]: searchQuery },
                  displayname: { [Op.substring]: searchQuery },
                  id: searchQuery,
                  javaId: searchQuery,
                  javaUsername: { [Op.substring]: searchQuery },
                  bedrockId: searchQuery,
                  bedrockUsername: { [Op.substring]: searchQuery },
                },
                inServer: true,
                spooncraft: true,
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
            color: `#${(member.color || 0x333333)
              .toString(16)
              .padStart(6, "0")}`,
            javaId: member.javaId,
            javaUsername: member.javaUsername,
            bedrockId: member.bedrockId,
            bedrockUsername: member.bedrockUsername,
          };
        },
      );

      const data: MemberListResponse = {
        page: page,
        totalPages: Math.ceil(members.count / limit),
        totalMembers: members.count,
        members: formattedMembers,
      };

      res.json(data);
    } catch (error) {
      logger.error("Error fetching players:", error);
      res.status(500).json({ error: "Internal Server Error" });
    }
  });

  router.get("/member", loadSession, async (req: Request, res: Response) => {
    try {
      const id = req.query.id as string;
      const javaId = req.query.javaId as string;
      const bedrockId = req.query.bedrockId as string;

      if (!id && !javaId && !bedrockId) {
        return res
          .status(400)
          .json({ error: "Must provide id, javaId, or bedrockId" });
      }

      const member = await Member.findOne({
        attributes: [
          "id",
          "username",
          "displayname",
          "avatar",
          "color",
          "xp",
          "javaId",
          "javaUsername",
          "bedrockId",
          "bedrockUsername",
        ],
        where: javaId
          ? { javaId: javaId }
          : bedrockId
            ? { bedrockId: bedrockId }
            : { id: id },
      });

      if (member) {
        const data: MemberInfo = {
          id: member.id,
          username: member.username,
          displayname: member.displayname || member.username,
          avatar:
            member.avatar || "https://cdn.discordapp.com/embed/avatars/0.png",
          color: `#${(member.color || 0x333333).toString(16).padStart(6, "0")}`,
          level: levelForXp(member.xp || 0),
          javaId: member.javaId,
          javaUsername: member.javaUsername,
          bedrockId: member.bedrockId,
          bedrockUsername: member.bedrockUsername,
        };

        if (req.member) {
          const isSelf = req.member.id === member.id;
          const perms = getMemberPermissions(client, req.member.id);
          const isMod = perms.includes("moderator");
          const isSpooncraft = perms.includes("spooncraft");
          const isEvents = perms.includes("events");

          let whereClause: WhereOptions<CaseAttributes> | null = {
            memberId: member.id,
          };

          if (isSelf) {
            // Self sees everything, BUT hide verbals if not staff
            if (isMod && isSpooncraft) {
              // See everything
            } else if (isMod) {
              whereClause = {
                ...whereClause,
                [Op.or]: [
                  { action: { [Op.ne]: "verbal" } },
                  { context: "discord" },
                  { context: "events" },
                ],
              };
            } else if (isSpooncraft) {
              whereClause = {
                ...whereClause,
                [Op.or]: [
                  { action: { [Op.ne]: "verbal" } },
                  { context: "spooncraft" },
                  { context: "events" },
                ],
              };
            } else if (isEvents) {
              whereClause = {
                ...whereClause,
                [Op.or]: [
                  { action: { [Op.ne]: "verbal" } },
                  { context: "events" },
                ],
              };
            } else {
              whereClause.action = { [Op.ne]: "verbal" };
            }
          } else if (isMod && isSpooncraft) {
            // Mods who are ALSO spooncraft see everything
          } else if (isMod) {
            // Mods see Discord and Events
            whereClause.context = { [Op.in]: ["discord", "events"] };
          } else if (isSpooncraft) {
            // Spooncraft sees Spooncraft and Events
            whereClause.context = { [Op.in]: ["spooncraft", "events"] };
          } else if (isEvents) {
            // Events sees Events Only
            whereClause.context = "events";
          } else {
            // Everyone else sees nothing
            whereClause = null;
          }

          if (whereClause) {
            const infractions = await Case.findAll({
              where: whereClause,
              order: [["createdAt", "DESC"]],
              include: {
                model: Member,
                as: "moderator",
              },
            });
            data.infractions = infractions;
          }
        }

        try {
          const guild = client.guilds.cache.get(config.guildId);
          if (guild) {
            const guildMember = await guild.members.fetch(member.id);
            if (guildMember) {
              data.roles = guildMember.roles.cache
                .filter((r) => r.name !== "@everyone")
                .sort((a, b) => b.position - a.position)
                .map((r) => ({
                  id: r.id,
                  name: r.name,
                  colors: r.colors,
                  icon: r.iconURL(),
                }));
            }
          }
        } catch (e) {
          logger.error(`Failed to fetch roles for ${member.id}`, e);
        }

        res.json(data);
      } else {
        res.status(404).json({ error: "Member not found" });
      }
    } catch (error) {
      logger.error("Error fetching member:", error);
      res.status(500).json({ error: "Internal Server Error" });
    }
  });

  router.get("/batch", async (req: Request, res: Response) => {
    try {
      const raw = (req.query.ids as string) || "";
      const ids = raw
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 50); // cap at 50 to prevent abuse

      if (ids.length === 0) {
        res.json([]);
        return;
      }

      const members = await Member.findAll({
        attributes: ["id", "username", "displayname", "avatar", "color"],
        where: { id: { [Op.in]: ids } },
      });

      const result: MemberInfo[] = members.map(
        (member: MemberInstance): MemberInfo => ({
          id: member.id,
          username: member.username,
          displayname: member.displayname || member.username,
          avatar:
            member.avatar || "https://cdn.discordapp.com/embed/avatars/0.png",
          color: `#${(member.color || 0x333333).toString(16).padStart(6, "0")}`,
        }),
      );

      res.json(result);
    } catch (error) {
      logger.error("Error fetching batch members:", error);
      res.status(500).json({ error: "Internal Server Error" });
    }
  });

  router.get("/uuidmap", async (req: Request, res: Response) => {
    try {
      const members = await Member.findAll({
        attributes: [
          "id",
          "username",
          "displayname",
          "javaId",
          "javaUsername",
          "bedrockId",
          "bedrockUsername",
        ],
        where: {
          spooncraft: true,
        },
      });

      const players: Record<string, MemberInstance> = {};

      for (const member of members) {
        if (member.javaId) {
          players[member.javaId] = member;
        }
        if (member.bedrockId) {
          players[parseInt(member.bedrockId).toString(16).padStart(32, "0")] =
            member;
        }
      }

      res.json(players);
    } catch (error) {
      logger.error("Error fetching statistics:", error);
      res.status(500).json({ error: "Internal Server Error" });
    }
  });

  return router;
};
