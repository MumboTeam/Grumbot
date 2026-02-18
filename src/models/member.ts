import type { CaseInstance } from "./case.js";
import type { DbInterface } from "./index.js";
import { Sequelize, DataTypes, Model, Optional } from "sequelize";

export interface MemberAttributes {
  id: string;
  username: string;
  displayname?: string | null;
  nickname?: string | null;
  avatar?: string | null;
  color?: number | null;
  xp?: number;
  inServer?: boolean;
  javaId?: string | null;
  javaUsername?: string | null;
  bedrockId?: string | null;
  bedrockUsername?: string | null;
  spooncraft?: boolean | null;
  spooncraftNotifications?: boolean | null;
  spooncraftEvents?: boolean | null;
}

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

  isLinked: () => boolean;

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
      color: { type: DataTypes.INTEGER, defaultValue: parseInt("0x50545a") },
      xp: { type: DataTypes.INTEGER, defaultValue: 0 },
      inServer: { type: DataTypes.BOOLEAN, defaultValue: true },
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

  (Member as any).associate = (models: DbInterface) => {
    Member.hasMany(models.Case, { foreignKey: "memberId", as: "cases" });
    Member.hasMany(models.Case, {
      foreignKey: "moderatorId",
      as: "moderatedCases",
    });

    Member.addHook("afterCreate", async (instance: MemberInstance) => {
      if (instance.javaId && instance.bedrockId) {
        const LinkedPlayer = models.LinkedPlayer;
        if (!LinkedPlayer) return;

        try {
          await LinkedPlayer.upsert({
            bedrockId: Buffer.from(instance.bedrockId.padStart(32, "0"), "hex"),
            javaUniqueId: Buffer.from(instance.javaId.replace(/-/g, ""), "hex"),
            javaUsername: instance.javaUsername || "",
          });
        } catch (error) {
          console.error("Failed to create LinkedPlayer:", error);
        }
      }
    });

    Member.addHook("afterUpdate", async (instance: MemberInstance) => {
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
                  bedrockId: Buffer.from(oldBedrockId.padStart(32, "0"), "hex"),
                },
              });
            }
          }

          await LinkedPlayer.upsert({
            bedrockId: Buffer.from(
              instance.bedrockId!.padStart(32, "0"),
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
                bedrockId: Buffer.from(oldBedrockId.padStart(32, "0"), "hex"),
              },
            });
          }
        }
      } catch (error) {
        console.error("Failed to sync LinkedPlayer:", error);
      }
    });
  };

  (Member as any).prototype.isLinked = function (this: MemberInstance) {
    return !!(this.javaId || this.bedrockId);
  };

  return Member;
};
