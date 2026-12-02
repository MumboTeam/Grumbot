import { EmbedBuilder, GuildMember } from "discord.js";
import db from "../models/index.js";
import { Op } from "sequelize";
import config from "../config.js";
import { logger } from "../utils/logger.js";

const { Case, Member } = db;

async function announceSpooncraft(member: GuildMember) {
  const memberData = await Member.findOne({ where: { id: member.id } });
  if (!memberData) return;

  const embed = new EmbedBuilder()
    .setColor(parseInt(config.colors.primary))
    .setTitle("New Spooncraft Player")
    .setDescription(`<@${member.id}> just joined Spooncraft!`)
    .addFields(
      [
        {
          name: "Minecraft: Java Edition IGN:",
          value: `\`${memberData.javaUsername}\``,
        },
        {
          name: "Minecraft: Bedrock Edition IGN:",
          value: `\`${memberData.bedrockUsername}\``,
        },
      ].filter(
        (field): field is { name: string; value: string } =>
          field.value !== "`null`" &&
          field.value !== "`undefined`" &&
          field.value !== "``",
      ),
    );

  const channel = member.guild.channels.cache.get(
    config.minecraft.spooncraftJoinMessageChannel,
  );
  if (channel && channel.isTextBased()) {
    await channel.send({ embeds: [embed] });
  }
}

export async function grantSpooncraftRole(member: GuildMember) {
  const latestBan = await Case.findOne({
    where: {
      memberId: member.id,
      context: "spooncraft",
      action: { [Op.in]: ["ban", "unban"] },
    },
    order: [
      ["createdAt", "DESC"],
      ["id", "DESC"],
    ],
  });

  // If they are permabanned, don't give them back the role
  if (latestBan && latestBan.action === "ban" && !latestBan.length) {
    return;
  }

  // Load the member from DB to get current flags
  const memberData = await Member.findOne({ where: { id: member.id } });
  if (!memberData) return; // I sure hope this already exists 💀 stupid typescript

  const updates: Record<string, boolean> = {};

  const handleRole = async (
    roleId: string,
    flag: boolean | null | undefined,
    flagName: string,
  ) => {
    if (flag === null || flag === undefined) {
      if (roleId && !member.roles.cache.has(roleId)) {
        try {
          await member.roles.add(roleId);
        } catch (e) {
          logger.error(
            `Failed to add ${flagName} role to ${member.user.tag}`,
            e,
          );
        }
      }

      // Only announce if the flag being changed is spooncraft bit
      if (flagName === "spooncraft") {
        announceSpooncraft(member);
      }

      updates[flagName] = true;
    } else if (flag === true) {
      if (roleId && !member.roles.cache.has(roleId)) {
        try {
          await member.roles.add(roleId);
        } catch (e) {
          logger.error(
            `Failed to restore ${flagName} role to ${member.user.tag}`,
            e,
          );
        }
      }
    }
  };

  await handleRole(
    config.minecraft.SpooncraftPlayerRole,
    memberData.spooncraft,
    "spooncraft",
  );

  await handleRole(
    config.minecraft.spooncraftNotificationsRole,
    memberData.spooncraftNotifications,
    "spooncraftNotifications",
  );

  await handleRole(
    config.minecraft.spooncraftEventsRole,
    memberData.spooncraftEvents,
    "spooncraftEvents",
  );

  await Member.update(updates, { where: { id: member.id } });
}
