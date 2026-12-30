import { Client } from "discord.js";
import config from "../config.js";
import { logger } from "./logger.js";

export type Permission =
  | "admin"
  | "spooncraftAdmin"
  | "moderator"
  | "spooncraft"
  | "events";

export const getMemberPermissions = (
  client: Client,
  memberId: string,
): Permission[] => {
  if (config.permissions.devIds.includes(memberId)) {
    return ["admin", "moderator", "spooncraftAdmin", "spooncraft", "events"];
  }

  try {
    const guild = client.guilds.cache.get(config.guildId);
    if (guild) {
      const guildMember = guild.members.cache.get(memberId);
      if (guildMember) {
        const perms = new Set<Permission>();
        const hasAnyRole = (roleIds: string[]) =>
          roleIds.some((id) => guildMember.roles.cache.has(id));

        if (hasAnyRole(config.permissions.admin)) {
          perms.add("admin");
          perms.add("moderator");
        }
        if (hasAnyRole(config.permissions.moderator)) {
          perms.add("moderator");
        }

        if (hasAnyRole(config.permissions.spooncraftAdmin)) {
          perms.add("spooncraftAdmin");
          perms.add("spooncraft");
        }
        if (hasAnyRole(config.permissions.spooncraft)) {
          perms.add("spooncraft");
        }

        if (hasAnyRole(config.permissions.events)) {
          perms.add("events");
        }

        return Array.from(perms);
      }
    }
  } catch (e) {
    logger.error("Error fetching permissions for user", e);
  }

  return [];
};
