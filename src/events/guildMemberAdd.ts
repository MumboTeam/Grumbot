import { Events, EmbedBuilder, GuildMember } from "discord.js";
import config from "../config.js";
import db from "../models/index.js";
import { getTimeSince } from "../utils/time.js";
import { levelForXp } from "../xp/index.js";

const { Member, Case } = db;

export default {
  name: Events.GuildMemberAdd,
  async execute(member: GuildMember) {
    //Check that we are paying attention to the right server
    if (member.guild.id != config.guildId) {
      return;
    }
    if (member.user.bot) return;

    const client = member.client;
    const age = getTimeSince(member.user.createdAt);

    const log = new EmbedBuilder()
      .setColor(parseInt(config.colors.success))
      .setAuthor({
        name: "Member Joined",
        iconURL: member.avatarURL() ?? member.user.avatarURL() ?? undefined,
      })
      .setDescription(`<@${member.id}> ${member.user.username}`)
      .addFields({
        name: "Account Age",
        value: `${age.years} years, ${age.months} months, ${age.days} days`,
      });

    const channel = client.channels.cache.get(config.logChannelId);

    await Promise.all([
      (async () => {
        if (channel && channel.isSendable()) {
          await channel.send({ embeds: [log] });
        }
      })(),
      (async () => {
        // Sync member to DB
        const [memberEntry] = await Member.upsert({
          id: member.id,
          username: member.user.username,
          displayname: member.displayName,
          nickname: member.nickname ?? undefined,
          avatar: member.displayAvatarURL(),
          color: member.displayColor,
          inServer: true,
        });

        // Upsert returns the values we passed, so we need to reload to get the XP
        await memberEntry.reload();

        // Restore level roles
        const currentXp = memberEntry.xp ?? 0;
        const currentLevel = levelForXp(currentXp);

        if (config.xp.rewards) {
          for (const [levelStr, roleId] of Object.entries(config.xp.rewards)) {
            const levelThreshold = parseInt(levelStr);
            if (!isNaN(levelThreshold) && currentLevel >= levelThreshold) {
              try {
                await member.roles.add(roleId);
              } catch (error) {
                console.error(
                  `Failed to restore level role ${roleId} for ${member.user.tag}:`,
                  error,
                );
              }
            }
          }
        }
      })(),
      (async () => {
        // Check for active Minecraft ban
        const recentCase = await Case.findOne({
          where: {
            memberId: member.id,
            context: "Minecraft",
          },
          order: [["createdAt", "DESC"]],
        });

        if (recentCase && recentCase.action === "Ban" && !recentCase.length) {
          try {
            await member.roles.add(config.minecraft.mcBannedRoleId);
          } catch (error) {
            console.error(
              `Failed to re-apply MC Banned role to ${member.user.tag}:`,
              error,
            );
          }
        }
      })(),
    ]);
  },
};
