import { Events, GuildBan, AuditLogEvent } from "discord.js";
import { executeModerationAction } from "../services/commands/moderationService.js";
import { logger } from "../utils/logger.js";
import config from "../config.js";

export default {
  name: Events.GuildBanRemove,
  async execute(ban: GuildBan) {
    if (ban.guild.id !== config.guildId) return;

    try {
      // Wait a moment for audit logs to be updated
      await new Promise((resolve) => setTimeout(resolve, 2000));

      const fetchedLogs = await ban.guild.fetchAuditLogs({
        limit: 1,
        type: AuditLogEvent.MemberBanRemove,
      });

      const unbanLog = fetchedLogs.entries.first();

      if (!unbanLog)
        return logger.warn(
          `A user was unbanned natively, but no audit log could be found`,
        );

      if (unbanLog.target?.id !== ban.user.id) return;

      // If Grumbot performed the unban, it was already handled by the command
      if (unbanLog.executor?.id === ban.client.user?.id) return;

      const reason = unbanLog.reason || "No reason provided";
      const executorId = unbanLog.executor?.id || ban.client.user?.id;
      if (!executorId) return;

      await executeModerationAction({
        client: ban.client,
        action: "unban",
        context: "discord",
        reason: reason,
        targetId: ban.user.id,
        targetSource: "discord",
        moderatorId: executorId,
        moderatorSource: "discord",
        isNative: true,
      });
    } catch (error) {
      logger.error("Error handling native unban:", error);
    }
  },
};
