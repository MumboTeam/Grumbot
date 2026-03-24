import { Events, EmbedBuilder, GuildMember, escapeMarkdown } from "discord.js";
import config from "../config.js";
import db from "../models/index.js";
import { logger } from "../utils/logger.js";

const { Member } = db;

export default {
  name: Events.GuildMemberUpdate,
  async execute(oldMember: GuildMember, newMember: GuildMember) {
    //Check that we are paying attention to the right server
    if (newMember.guild.id != config.guildId) {
      return;
    }

    const client = newMember.client;
    if (newMember.user.bot) return;

    const channel = client.channels.cache.get(config.logChannelId);

    const tasks: Promise<void>[] = [];
    const sendLog = async (embed: EmbedBuilder) => {
      if (channel && channel.isSendable()) {
        await channel.send({ embeds: [embed] });
      }
    };

    const removedRoles = oldMember.roles.cache.filter(
      (role) => !newMember.roles.cache.has(role.id),
    );
    if (removedRoles.size > 0) {
      const log = new EmbedBuilder()
        .setColor(parseInt(config.colors.primary))
        .setAuthor({
          name: escapeMarkdown(newMember.user.username),
          iconURL:
            newMember.avatarURL() ?? newMember.user.avatarURL() ?? undefined,
        })
        .setDescription(
          `<@${newMember.id}> **was removed from the ${removedRoles.size > 1 ? "roles" : "role"} \`${removedRoles.map(
            (r) => r.name,
          )}\`**`,
        );
      
      logger.debug(`${newMember.user.username} was removed from the ${removedRoles.size > 1 ? "roles" : "role"} ${removedRoles.map(
        (r) => r.name,
      )}`)

      tasks.push(sendLog(log));
    }

    // If the role(s) are present on the new member object but are not on the old one (i.e role(s) were added)
    const addedRoles = newMember.roles.cache.filter(
      (role) => !oldMember.roles.cache.has(role.id),
    );
    if (addedRoles.size > 0) {
      const log = new EmbedBuilder()
        .setColor(parseInt(config.colors.primary))
        .setAuthor({
          name: escapeMarkdown(newMember.user.username),
          iconURL:
            newMember.avatarURL() ?? newMember.user.avatarURL() ?? undefined,
        })
        .setDescription(
          `<@${newMember.id}> **was given the role${addedRoles.size > 1 ? "s" : ""} \`${addedRoles.map(
            (r) => r.name,
          )}\`**`,
        );

      logger.debug(`${newMember.user.username} was given the ${addedRoles.size > 1 ? "roles" : "role"} ${addedRoles.map(
        (r) => r.name,
      )}`)
      tasks.push(sendLog(log));
    }

    // Nickname update
    if (newMember.nickname != oldMember.nickname) {
      const log = new EmbedBuilder()
        .setColor(parseInt(config.colors.primary))
        .setAuthor({
          name: escapeMarkdown(newMember.user.username),
          iconURL:
            newMember.avatarURL() ?? newMember.user.avatarURL() ?? undefined,
        })
        .setDescription(`<@${newMember.id}> **nickname changed**`)
        .addFields(
          { name: "Before", value: oldMember.nickname ?? "`None`" },
          { name: "After", value: newMember.nickname ?? "`None`" },
        );

      logger.debug(`${newMember.user.username} nickname changed from ${oldMember.nickname ?? "None"} to ${newMember.nickname ?? "None"}`)

      tasks.push(sendLog(log));
    }

    // Sync to DB
    tasks.push(
      (async () => {
        const dbMember = await Member.findOne({ where: { id: newMember.id } });
        if (dbMember) {
          await dbMember.update({
            displayname: newMember.displayName,
            nickname: newMember.nickname ?? undefined,
            color: newMember.displayColor, // Roles update might change color
            avatar: newMember.displayAvatarURL(), // Guild avatar might change
          });
        }
      })(),
    );

    await Promise.all(tasks);
  },
};
