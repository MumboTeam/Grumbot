import type { CaseInstance } from "./case.js";
import type { DbInterface } from "./index.js";
import { Sequelize, DataTypes, Model, Optional } from "sequelize";

export interface MemberAttributes {
  id: string;
  username: string;
  displayname?: string;
  nickname?: string;
  avatar?: string;
  color?: number;
  xp?: number;
  inServer?: boolean;
  javaId?: string;
  javaUsername?: string;
  bedrockId?: string;
  bedrockUsername?: string;
  spooncraft?: boolean;
  spooncraftNotifications?: boolean;
  spooncraftEvents?: boolean;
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
  };

  (Member as any).prototype.isLinked = function (this: MemberInstance) {
    return !!(this.javaId || this.bedrockId);
  };

  return Member;
};
