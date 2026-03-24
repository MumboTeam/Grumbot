import { Client, TextChannel } from "discord.js";
import db from "../models/index.js";
import { Op } from "sequelize";
import { ReminderInstance } from "../models/reminder.js";
import { PollingScheduler } from "../utils/scheduler.js";
import { DiscordAPIError } from "discord.js";
import { logger } from "../utils/logger.js";

const POLL_INTERVAL = 24 * 60 * 60 * 1000; // 24 hours
let reminderScheduler: PollingScheduler<ReminderInstance>;

export const initScheduler = (client: Client) => {
  reminderScheduler = new PollingScheduler<ReminderInstance>(
    POLL_INTERVAL,
    async () => {
      logger.info("Scheduling reminders for the next 24 hours...");
      const reminders = await db.Reminder.findAll({
        where: {
          timestamp: {
            [Op.lte]: new Date(Date.now() + POLL_INTERVAL),
          },
        },
      });
      logger.info(`Found ${reminders.length} reminders to check.`);
      return reminders;
    },
    (reminder) => reminder.id,
    (reminder) => reminder.timestamp,
    async (reminderItem) => await handleReminder(client, reminderItem.id),
  );

  reminderScheduler.init();
};

export function scheduleReminder(reminder: ReminderInstance) {
  if (!reminderScheduler) return;
  reminderScheduler.schedule(reminder);
}

export function cancelReminder(reminderId: number) {
  if (!reminderScheduler) return;
  reminderScheduler.cancel(reminderId);
}

async function handleReminder(client: Client, reminderId: number) {
  const reminder = (await db.Reminder.findByPk(
    reminderId,
  )) as ReminderInstance | null;
  if (!reminder) return;

  const mentionParts: string[] = [];
  if (reminder.targetUsers) {
    mentionParts.push(
      ...reminder.targetUsers.split(",").map((id: string) => `<@${id}>`),
    );
  }
  if (reminder.targetRoles) {
    mentionParts.push(
      ...reminder.targetRoles.split(",").map((id: string) => `<@&${id}>`),
    );
  }

  const mentions = mentionParts.join(" ");
  const messageContent =
    mentions.length > 0
      ? `🔔 **Reminder:** ${mentions} ${reminder.message}`
      : `🔔 **Reminder:** ${reminder.message}`;

  try {
    if (reminder.channelId) {
      const channel = (await client.channels.fetch(
        reminder.channelId,
      )) as TextChannel;
      if (channel && channel.isTextBased()) {
        await channel.send(messageContent);
      } else {
        logger.warn(
          `Reminder channel ${reminder.channelId} not found or not text-based. DMing instead.`,
        );
        reminder.channelId = null;
        await reminder.save();
      }
    } else {
      const member = await client.users.fetch(reminder.memberId);
      if (member) {
        await member.send(messageContent);
      }
    }
  } catch (e) {
    if (e instanceof DiscordAPIError && e.code === 50001) {
      // Cannot send messages in channel. DM instead.
      const member = await client.users.fetch(reminder.memberId);
      if (member) {
        await member.send(
          messageContent +
            `\n\n-# This reminder was intended for <#${reminder.channelId}>. Am I missing permissions?`,
        );
      }
    } else {
      logger.error(`Failed to send reminder ${reminder.id}:`, { error: e });
      throw e;
    }
  }

  // Handle Repeat
  if (reminder.repeat_type === "none") {
    await reminder.destroy();
  } else {
    let nextTime = new Date(reminder.timestamp);

    while (nextTime <= new Date()) {
      switch (reminder.repeat_type) {
        case "daily":
          nextTime.setDate(nextTime.getDate() + 1);
          break;
        case "weekly":
          nextTime.setDate(nextTime.getDate() + 7);
          break;
        case "monthly":
          nextTime.setMonth(nextTime.getMonth() + 1);
          break;
        case "yearly":
          nextTime.setFullYear(nextTime.getFullYear() + 1);
          break;
      }
    }

    reminder.timestamp = nextTime;
    await reminder.save();
    scheduleReminder(reminder);
  }
}
