import { Events, GuildBan, AuditLogEvent } from "discord.js";
import { executeModerationAction } from "../services/commands/moderationService.js";
import { logger } from "../utils/logger.js";
import config from "../config.js";

export default {
  name: Events.GuildBanAdd,
  async execute(ban: GuildBan) {
    if (ban.guild.id !== config.guildId) return;

    try {
      // Wait a moment for audit logs to be updated
      await new Promise((resolve) => setTimeout(resolve, 2000));

      const fetchedLogs = await ban.guild.fetchAuditLogs({
        limit: 1,
        type: AuditLogEvent.MemberBanAdd,
      });

      const banLog = fetchedLogs.entries.first();

      if (!banLog)
        return logger.warn(
          `A user was banned natively, but no audit log could be found`,
        );

      // Ensure the log is for the target user
      if (banLog.target?.id !== ban.user.id) return;

      // If Grumbot performed the ban, it was already handled by the command
      if (banLog.executor?.id === ban.client.user?.id) return;

      const reason = banLog.reason || "No reason provided";
      const executorId = banLog.executor?.id || ban.client.user?.id;
      if (!executorId) return;

      await executeModerationAction({
        client: ban.client,
        action: "ban",
        context: "discord",
        reason: reason,
        targetId: ban.user.id,
        targetSource: "discord",
        moderatorId: executorId,
        moderatorSource: "discord",
        isNative: true,
      });
    } catch (error) {
      logger.error("Error handling native ban:", error);
    }
  },
};
