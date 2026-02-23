import { Client, TextChannel } from "discord.js";
import db from "../models/index.js";
import { Op } from "sequelize";
import { ReminderInstance } from "../models/reminder.js";

const activeReminderTimers = new Set<number>();

export const initScheduler = (client: Client) => {
  scheduleReminders(client);

  setInterval(
    () => {
      scheduleReminders(client);
    },
    24 * 60 * 60 * 1000,
  );
};

async function scheduleReminders(client: Client) {
  console.log("Scheduling reminders for the next 24 hours...");
  const now = new Date();
  const next24h = new Date(now.getTime() + 24 * 60 * 60 * 1000);

  try {
    const reminders = await db.Reminder.findAll({
      where: {
        timestamp: {
          [Op.lte]: next24h,
        },
      },
    });

    console.log(`Found ${reminders.length} reminders to check.`);

    for (const reminder of reminders) {
      scheduleReminder(client, reminder);
    }
  } catch (error) {
    console.error("Error scheduling reminders:", error);
  }
}

export function scheduleReminder(client: Client, reminder: ReminderInstance) {
  if (activeReminderTimers.has(reminder.id)) return;

  const delay = Math.max(0, reminder.timestamp.getTime() - Date.now());

  if (delay <= 24 * 60 * 60 * 1000) {
    activeReminderTimers.add(reminder.id);

    if (delay <= 0) {
      handleReminder(client, reminder.id);
    } else {
      setTimeout(() => {
        handleReminder(client, reminder.id);
      }, delay);
    }
  }
}

export function cancelReminder(reminderId: number) {
  activeReminderTimers.delete(reminderId);
}

async function handleReminder(client: Client, reminderId: number) {
  // Clean from active timers
  activeReminderTimers.delete(reminderId);

  const reminder = await db.Reminder.findByPk(reminderId);
  if (!reminder) return;

  try {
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

    if (reminder.channelId) {
      const channel = (await client.channels.fetch(
        reminder.channelId,
      )) as TextChannel;
      if (channel && channel.isTextBased()) {
        await channel.send(messageContent);
      } else {
        console.warn(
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
    console.error(`Failed to send reminder ${reminder.id}:`, e);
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
      }
    }

    reminder.timestamp = nextTime;
    await reminder.save();
    scheduleReminder(client, reminder);
  }
}
