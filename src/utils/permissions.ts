import { Client } from "discord.js";
import config from "../config.js";

export const getMemberPermissions = (
  client: Client,
  memberId: string
): string[] => {
  if (config.permissions.devIds.includes(memberId)) {
    return ["admin", "moderator", "spooncraft", "events"];
  }

  try {
    const guild = client.guilds.cache.get(config.guildId);
    if (guild) {
      const guildMember = guild.members.cache.get(memberId);
      if (guildMember) {
        const perms: string[] = [];
        if (guildMember.roles.cache.has(config.permissions?.admin))
          perms.push("admin");
        if (guildMember.roles.cache.has(config.permissions?.moderator))
          perms.push("moderator");
        if (guildMember.roles.cache.has(config.permissions?.spooncraft))
          perms.push("spooncraft");
        if (guildMember.roles.cache.has(config.permissions?.events))
          perms.push("events");

        return perms;
      }
    }
  } catch (e) {
    console.error("Error fetching permissions for user", e);
  }

  return [];
};
