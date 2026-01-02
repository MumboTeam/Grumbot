import type { MemberInstance } from "./member.js";
import type { DbInterface } from "./index.js";
import { Sequelize, DataTypes, Model, Optional } from "sequelize";

export interface McCaseAttributes {
  id: number;
  memberId: string;
  moderatorId?: string | null;
  action: "Verbal" | "Warn" | "Mute" | "Unmute" | "Ban";
  length?: number;
  reason?: string;
  notebookMsgId?: string;
  createdAt: Date;
}

interface McCaseCreationAttributes extends Optional<McCaseAttributes, "id" | "moderatorId" | "length" | "reason" | "notebookMsgId" | "createdAt"> {}

export interface McCaseInstance extends Model<McCaseAttributes, McCaseCreationAttributes>, McCaseAttributes {
    member?: MemberInstance;
    moderator?: MemberInstance;
    
    associate?: (models: DbInterface) => void;
}

export default (sequelize: Sequelize) => {
  const McCase = sequelize.define<McCaseInstance>(
    "McCase",
    {
      id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
      memberId: {
        type: DataTypes.STRING,
        allowNull: false,
        references: { model: "Members", key: "id" },
      },
      moderatorId: {
        type: DataTypes.STRING,
        references: { model: "Members", key: "id" },
      },
      action: {
        type: DataTypes.STRING,
        allowNull: false,
        validate: { isIn: [["Verbal", "Warn", "Mute", "Unmute", "Ban"]] },
      },
      length: { type: DataTypes.INTEGER },
      reason: { type: DataTypes.TEXT },
      notebookMsgId: { type: DataTypes.STRING },
      createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    },
    {
      timestamps: false,
    }
  );

  (McCase as any).associate = (models: DbInterface) => {
    McCase.belongsTo(models.Member, {
      foreignKey: "memberId",
      as: "member",
      onDelete: "CASCADE",
    });
    McCase.belongsTo(models.Member, {
      foreignKey: "moderatorId",
      as: "moderator",
      onDelete: "SET NULL",
    });
  };
  return McCase;
};
