import { GuildMember } from "discord.js";
import db from "../models/index.js";
import { XpMultiplierInstance } from "../models/xpMultiplier.js";
import { logger } from "../utils/logger.js";

const { XpMultiplier } = db;

class XpService {
  private globalMultiplier: number = 1;
  private roleMultipliers: Map<string, number> = new Map();
  private channelMultipliers: Map<string, number> = new Map();
  private initialized: boolean = false;

  constructor() {
    this.refreshCache();
  }

  public async refreshCache(): Promise<void> {
    try {
      const multipliers = await XpMultiplier.findAll();

      this.globalMultiplier = 1;
      this.roleMultipliers.clear();
      this.channelMultipliers.clear();

      multipliers.forEach((m: XpMultiplierInstance) => {
        if (m.type === "global") {
          this.globalMultiplier = m.value;
        } else if (m.type === "role") {
          this.roleMultipliers.set(m.targetId, m.value);
        } else if (m.type === "channel") {
          this.channelMultipliers.set(m.targetId, m.value);
        }
      });

      this.initialized = true;
      logger.info("XP Multipliers cached refreshed");
    } catch (error) {
      logger.error("Failed to refresh XP multipliers cache:", { error });
    }
  }

  public async getMultiplier(
    member: GuildMember,
    channelId: string,
  ): Promise<number> {
    if (!this.initialized) {
      await this.refreshCache();
    }

    const multiplier = this.globalMultiplier;

    let channelMult = 1;
    if (this.channelMultipliers.has(channelId)) {
      channelMult = this.channelMultipliers.get(channelId)!;
    }

    let maxRoleMult = 1;
    let roleMatchFound = false;

    this.roleMultipliers.forEach((val, roleId) => {
      if (member.roles.cache.has(roleId)) {
        if (!roleMatchFound || val > maxRoleMult) {
          maxRoleMult = val;
          roleMatchFound = true;
        }
      }
    });

    return multiplier * channelMult * maxRoleMult;
  }
}

const xpService = new XpService();
export default xpService;
