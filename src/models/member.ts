import type { CaseInstance } from "./case.js";
import type { SessionInstance } from "./session.js";
import type { ApiKeyInstance } from "./apiKey.js";
import type { DbInterface } from "./index.js";
import { Sequelize, DataTypes, Model, Optional } from "sequelize";
import { logger } from "../utils/logger.js";

export interface MemberAttributes {
  id: string;
  username: string;
  displayname?: string | null;
  nickname?: string | null;
  avatar?: string | null;
  color?: number | null;
  xp?: number;
  inServer?: boolean;
  lastActiveAt?: Date | null;
  javaId?: string | null;
  javaUsername?: string | null;
  bedrockId?: string | null;
  bedrockUsername?: string | null;
  spooncraft?: boolean | null;
  spooncraftNotifications?: boolean | null;
  spooncraftEvents?: boolean | null;
}

export interface MinecraftAccount {
  accountType: string | null;
  mcName: string | null;
  mcId: string | null;
}

type MemberPrototype = MemberInstance & {
  isLinked: () => boolean;
  getPrimaryMinecraftAccount: () => MinecraftAccount;
};

type MemberCreationAttributes = Optional<
  MemberAttributes,
  | "xp"
  | "color"
  | "inServer"
  | "spooncraft"
  | "spooncraftNotifications"
  | "spooncraftEvents"
>;

export interface MemberInstance
  extends Model<MemberAttributes, MemberCreationAttributes>, MemberAttributes {
  cases?: CaseInstance[];
  moderatedCases?: CaseInstance[];
  sessions?: SessionInstance[];
  apiKeys?: ApiKeyInstance[];

  isLinked: () => boolean;
  getPrimaryMinecraftAccount: () => MinecraftAccount;

  associate?: (models: DbInterface) => void;
}

export default (sequelize: Sequelize) => {
  const Member = sequelize.define<MemberInstance>(
    "Member",
    {
      id: { type: DataTypes.STRING, primaryKey: true },
      username: { type: DataTypes.STRING, allowNull: false },
      displayname: { type: DataTypes.STRING },
      nickname: { type: DataTypes.STRING },
      avatar: { type: DataTypes.STRING },
      color: { type: DataTypes.INTEGER },
      xp: { type: DataTypes.INTEGER, defaultValue: 0 },
      inServer: { type: DataTypes.BOOLEAN, defaultValue: true },
      lastActiveAt: { type: DataTypes.DATE, allowNull: true },
      javaId: { type: DataTypes.STRING },
      javaUsername: { type: DataTypes.STRING(16), allowNull: true },
      bedrockId: { type: DataTypes.STRING },
      bedrockUsername: { type: DataTypes.STRING(16), allowNull: true },
      spooncraft: { type: DataTypes.BOOLEAN, allowNull: true },
      spooncraftNotifications: { type: DataTypes.BOOLEAN, allowNull: true },
      spooncraftEvents: { type: DataTypes.BOOLEAN, allowNull: true },
    },
    {
      timestamps: false,
      indexes: [
        {
          unique: false,
          fields: ["xp"],
        },
      ],
    },
  );

  (
    Member as typeof Member & {
      associate: (models: DbInterface) => void;
    }
  ).associate = (models) => {
    Member.hasMany(models.Case, {
      foreignKey: "memberId",
      as: "cases",
      onDelete: "CASCADE",
    });
    Member.hasMany(models.Case, {
      foreignKey: "moderatorId",
      as: "moderatedCases",
      onDelete: "SET NULL",
    });
    Member.hasMany(models.Session, {
      foreignKey: "memberId",
      as: "sessions",
      onDelete: "CASCADE",
    });
    Member.hasMany(models.ApiKey, {
      foreignKey: "memberId",
      as: "apiKeys",
    });

    Member.addHook("afterSave", async (instance: MemberInstance) => {
      const LinkedPlayer = models.LinkedPlayer;
      if (!LinkedPlayer) return;

      const hasBothIds =
        instance.javaId &&
        instance.bedrockId &&
        instance.javaId !== "" &&
        instance.bedrockId !== "";

      try {
        if (hasBothIds) {
          // If bedrockId changed, we need to delete the old record since it's the primary key
          if (instance.changed("bedrockId")) {
            const oldBedrockId = instance.previous("bedrockId");
            if (oldBedrockId) {
              await LinkedPlayer.destroy({
                where: {
                  bedrockId: Buffer.from(
                    BigInt(oldBedrockId).toString(16).padStart(32, "0"),
                    "hex",
                  ),
                },
              });
            }
          }

          await LinkedPlayer.upsert({
            bedrockId: Buffer.from(
              BigInt(instance.bedrockId!).toString(16).padStart(32, "0"),
              "hex",
            ),
            javaUniqueId: Buffer.from(
              instance.javaId!.replace(/-/g, ""),
              "hex",
            ),
            javaUsername: instance.javaUsername || "",
          });
        } else {
          // check if either ID changed, and if so, try to find the "valid pair"
          const oldBedrockId = instance.changed("bedrockId")
            ? instance.previous("bedrockId")
            : instance.bedrockId;
          const oldJavaId = instance.changed("javaId")
            ? instance.previous("javaId")
            : instance.javaId;

          // delete if we had a valid pair before
          if (oldBedrockId && oldJavaId) {
            await LinkedPlayer.destroy({
              where: {
                bedrockId: Buffer.from(
                  BigInt(oldBedrockId).toString(16).padStart(32, "0"),
                  "hex",
                ),
              },
            });
          }
        }
      } catch (error) {
        logger.error("Failed to sync LinkedPlayer:", error);
      }
    });
  };

  (Member.prototype as MemberPrototype).isLinked = function (
    this: MemberInstance,
  ) {
    return !!(this.javaId || this.bedrockId);
  };

  (Member.prototype as MemberPrototype).getPrimaryMinecraftAccount = function (
    this: MemberInstance,
  ) {
    let accountType: string | null = null;
    let mcName: string | null = null;
    let mcId: string | null = null;

    if (this.javaId) {
      accountType = "Java";
      mcName = this.javaUsername || "Unknown";
      mcId = this.javaId;
    } else if (this.bedrockId) {
      accountType = "Bedrock";
      mcName = this.bedrockUsername || "Unknown";
      mcId = this.bedrockId;
    }

    return { accountType, mcName, mcId };
  };

  return Member;
};
