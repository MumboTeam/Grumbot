import type { MemberInstance } from "./member.js";
import type { DbInterface } from "./index.js";
import { Sequelize, DataTypes, Model, Optional } from "sequelize";

export interface CaseAttributes {
  id: number;
  memberId: string;
  moderatorId: string | null;
  action: "verbal" | "warn" | "mute" | "unmute" | "kick" | "ban" | "unban";
  length?: number;
  reason?: string;
  notebookMsgId?: string;
  context: "discord" | "spooncraft" | "events";
  createdAt: Date;
}

type CaseCreationAttributes = Optional<
  CaseAttributes,
  | "id"
  | "moderatorId"
  | "length"
  | "reason"
  | "notebookMsgId"
  | "context"
  | "createdAt"
>;

export interface CaseInstance
  extends Model<CaseAttributes, CaseCreationAttributes>, CaseAttributes {
  member?: MemberInstance;
  moderator?: MemberInstance;
  associate?: (models: DbInterface) => void;
}

export default (sequelize: Sequelize) => {
  const Case = sequelize.define<CaseInstance>(
    "Case",
    {
      id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
      memberId: {
        type: DataTypes.STRING,
        allowNull: false,
        references: { model: "Members", key: "id" },
      },
      moderatorId: {
        type: DataTypes.STRING,
        allowNull: true,
        references: { model: "Members", key: "id" },
      },
      action: {
        type: DataTypes.STRING,
        allowNull: false,
        validate: {
          isIn: [["verbal", "warn", "mute", "unmute", "kick", "ban", "unban"]],
        },
      },
      length: { type: DataTypes.BIGINT },
      reason: { type: DataTypes.TEXT },
      notebookMsgId: { type: DataTypes.STRING },
      context: { type: DataTypes.STRING, defaultValue: "discord" },
      createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    },
    {
      timestamps: false,
    },
  );

  (
    Case as typeof Case & {
      associate: (models: DbInterface) => void;
    }
  ).associate = (models) => {
    Case.belongsTo(models.Member, {
      foreignKey: "memberId",
      as: "member",
      onDelete: "CASCADE",
    });
    Case.belongsTo(models.Member, {
      foreignKey: "moderatorId",
      as: "moderator",
      onDelete: "SET NULL",
    });
  };

  return Case;
};
