import {
  Events,
  EmbedBuilder,
  GuildMember,
  escapeMarkdown,
  AuditLogEvent,
} from "discord.js";
import config from "../config.js";
import db from "../models/index.js";
import { logger } from "../utils/logger.js";
import { executeModerationAction } from "../services/commands/moderationService.js";
import { removePremiumRoles } from "../services/roleSelection.js";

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

      logger.debug(
        `${newMember.user.username} was removed from the ${removedRoles.size > 1 ? "roles" : "role"} ${removedRoles.map(
          (r) => r.name,
        )}`,
      );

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

      logger.debug(
        `${newMember.user.username} was given the ${addedRoles.size > 1 ? "roles" : "role"} ${addedRoles.map(
          (r) => r.name,
        )}`,
      );
      tasks.push(sendLog(log));
    }

    // Remove premium roles from members who no longer have a premium requirement role
    if (removedRoles.size > 0 || addedRoles.size > 0) {
      removePremiumRoles(newMember).catch((error) =>
        logger.error("Failed to remove premium roles:", error),
      );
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

      logger.debug(
        `${newMember.user.username} nickname changed from ${oldMember.nickname ?? "None"} to ${newMember.nickname ?? "None"}`,
      );

      tasks.push(sendLog(log));
    }

    // Native Timeout Logging
    if (
      newMember.communicationDisabledUntilTimestamp !==
      oldMember.communicationDisabledUntilTimestamp
    ) {
      tasks.push(
        (async () => {
          try {
            await new Promise((resolve) => setTimeout(resolve, 2000));
            const fetchedLogs = await newMember.guild.fetchAuditLogs({
              limit: 5,
              type: AuditLogEvent.MemberUpdate,
            });

            const updateLog = fetchedLogs.entries.find(
              (entry) =>
                entry.target?.id === newMember.id &&
                entry.changes.some(
                  (c) => c.key === "communication_disabled_until",
                ),
            );

            if (updateLog) {
              if (updateLog.executor?.id === client.user?.id) return; // Grumbot handled it

              const isMute = newMember.isCommunicationDisabled();
              const action = isMute ? "mute" : "unmute";
              const reason = updateLog.reason || `No reason provided`;
              const executorId = updateLog.executor?.id || client.user?.id;

              if (!executorId) return;

              let duration = null;
              if (isMute && newMember.communicationDisabledUntilTimestamp) {
                duration =
                  newMember.communicationDisabledUntilTimestamp - Date.now();
              }

              await executeModerationAction({
                client: client,
                action: action,
                context: "discord",
                reason: reason,
                duration: duration,
                targetId: newMember.id,
                targetSource: "discord",
                moderatorId: executorId,
                moderatorSource: "discord",
                isNative: true,
              });
            }
          } catch (error) {
            logger.error("Error handling native timeout:", error);
          }
        })(),
      );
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
