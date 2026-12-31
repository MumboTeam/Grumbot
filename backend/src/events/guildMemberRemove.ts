import { Events, EmbedBuilder, GuildMember, escapeMarkdown } from "discord.js";
import db from "../models/index.js";
import config from "../config.js";
import { recordMemberLeave } from "../services/activityStats.js";

const { Member } = db;

export default {
  name: Events.GuildMemberRemove,
  async execute(member: GuildMember) {
    if (member.guild.id != config.guildId) return;
    if (member.user.bot) return;
    recordMemberLeave();

    const client = member.client;
    const log = new EmbedBuilder()
      .setColor(parseInt(config.colors.alert))
      .setAuthor({
        name: "Member Left",
        iconURL: member.avatarURL() ?? member.user.avatarURL() ?? undefined,
      })
      .setDescription(
        `<@${member.id}> ${escapeMarkdown(member.user.username)}`,
      );

    const channel = client.channels.cache.get(config.logChannelId);
    await Promise.all([
      (async () => {
        if (channel && channel.isSendable()) {
          await channel.send({ embeds: [log] });
        }
      })(),
      (async () => {
        const dbMember = await Member.findOne({
          where: { id: member.id },
        });

        if (dbMember) {
          await dbMember.update({ inServer: false });
        }
      })(),
    ]);
  },
};
