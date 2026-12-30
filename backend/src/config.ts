import fs from "node:fs";
import path from "node:path";
import toml from "@iarna/toml";
import { Dialect } from "sequelize";
import { ROOT_DIR } from "./utils/paths.js";

interface AppConfig {
  guildId: string;
  staffGuildId: string;
  reportChannelId: string;
  reportPingRoleId: string;
  logChannelId: string;
  notebookChannelId: string;
  honeypotBotId: string;
  honeypotThreadId: string;
  mcNotebookChannelId: string;
  eventsNotebookChannelId: string;
  rankCheckChannelId: string;
  buildShareChannelId: string;
  buildShareEmoji: string;
  genImagesChannelId: string;
  ignoredChannels: string[];
  minecraft: {
    FgPrefix: string;
    spooncraftLevel: number;
    spooncraftMutedRoleId: string;
    SpooncraftPlayerRole: string;
    spooncraftNotificationsRole: string;
    spooncraftEventsRole: string;
    spooncraftJoinMessageChannel: string;

    eventsLevel: number;
    eventsBannedRoleId: string;
    eventsMutedRoleId: string;
  };
  colors: {
    primary: string;
    success: string;
    alert: string;
  };
  xp: {
    curve: string;
    levelUpMessages: boolean;
    awardMin: number;
    awardMax: number;
    cooldown: number;
    levelUpMessage: string;
    rewards: Record<string, string>;
  };
  youtube: {
    videoAnnouncementMessage: string;
    videoPingRole: string;
    videoAlertChannelId: string;
  };
  permissions: {
    admin: string[];
    moderator: string[];
    spooncraftAdmin: string[];
    spooncraft: string[];
    events: string[];
    devIds: string[];
  };
  role_selection: {
    premium_requirement_roles: string[];
    roles: { id: string; emoji: string }[];
    premium_roles: { id: string; emoji: string }[];
  };
}

interface Secrets {
  token: string;
  clientId: string;
  client_secret: string;
  db_dialect: Dialect;
  db_host: string;
  db_user: string;
  db_password: string;
  db_database: string;
  floodgate_db_dialect: Dialect;
  floodgate_db_host: string;
  floodgate_db_user: string;
  floodgate_db_password: string;
  floodgate_db_database: string;
  redisHost: string;
  redisPort: number;
  redisUser: string;
  redisPassword: string;
  redisTls: boolean;
  redisServername: string;
  youtubeCallbackUrl: string;
  youtubeHubSecret: string;
  discordApiUrl: string;
  discordRedirectUrl: string;
  encryptionKey: string;
}

function loadTomlIfExists<T>(filePath: string): T {
  if (!fs.existsSync(filePath)) return {} as T;
  const raw = fs.readFileSync(filePath, "utf8");
  return toml.parse(raw) as unknown as T;
}

const appConfigPath = path.join(ROOT_DIR, "config", "config.toml");
const secretsPath = path.join(ROOT_DIR, "config", "secrets.toml");
const config = loadTomlIfExists<AppConfig>(appConfigPath);
const secrets = loadTomlIfExists<Secrets>(secretsPath);

export default {
  ...config,
  secrets: {
    ...secrets,
  },
} as AppConfig & { secrets: Secrets };
