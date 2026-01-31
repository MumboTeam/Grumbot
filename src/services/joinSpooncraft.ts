import { GuildMember } from "discord.js";
import db from "../models/index.js";
import { Op } from "sequelize";
import config from "../config.js";

const { Case, Member } = db;

export async function grantSpooncraftRole(member: GuildMember) {
  const latestBan = await Case.findOne({
    where: {
      memberId: member.id,
      context: "Minecraft",
      action: { [Op.in]: ["Ban", "Unban"] },
    },
    order: [
      ["createdAt", "DESC"],
      ["id", "DESC"],
    ],
  });

  // If they are permabanned, don't give them back the role
  if (latestBan && latestBan.action === "Ban" && !latestBan.length) {
    return;
  }

  if (!member.roles.cache.has(config.minecraft.SpooncraftPlayerRole)) {
    await member.roles.add(config.minecraft.SpooncraftPlayerRole);
  }

  await Member.update({ spooncraft: true }, { where: { id: member.id } });
}
