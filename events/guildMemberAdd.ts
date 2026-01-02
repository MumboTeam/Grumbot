import { Events, EmbedBuilder, GuildMember } from "discord.js";
import config from "../config/index.js";
import db from "../models/index.js";
import { getTimeSince } from "../utils/time.js";

const { Member } = db;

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
        await Member.upsert({
          id: member.id,
          username: member.user.username,
          displayname: member.displayName,
          nickname: member.nickname ?? undefined,
          avatar: member.displayAvatarURL(),
          color: member.displayColor,
          inServer: true,
        });
      })(),
    ]);
  },
};
