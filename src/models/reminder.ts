import type { DbInterface } from "./index.js";
import { Sequelize, DataTypes, Model, Optional } from "sequelize";

export interface ReminderAttributes {
  id: number;
  message: string;
  timestamp: Date;
  repeat_type: "none" | "daily" | "weekly" | "monthly" | "yearly";
  memberId: string;
  channelId?: string | null;
  targetUsers?: string | null;
  targetRoles?: string | null;
}

type ReminderCreationAttributes = Optional<ReminderAttributes, "id">;

export interface ReminderInstance
  extends
    Model<ReminderAttributes, ReminderCreationAttributes>,
    ReminderAttributes {
  associate?: (models: DbInterface) => void;
}

export default (sequelize: Sequelize) => {
  const Reminder = sequelize.define<ReminderInstance>(
    "Reminder",
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      message: {
        type: DataTypes.TEXT,
        allowNull: false,
      },
      timestamp: {
        type: DataTypes.DATE,
        allowNull: false,
      },
      repeat_type: {
        type: DataTypes.STRING,
        allowNull: false,
        defaultValue: "none",
        validate: {
          isIn: [["none", "daily", "weekly", "monthly", "yearly"]],
        },
      },
      memberId: {
        type: DataTypes.STRING,
        allowNull: false,
        references: {
          model: "Members",
          key: "id",
        },
      },
      channelId: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      targetUsers: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      targetRoles: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
    },
    {
      tableName: "reminders",
      timestamps: false,
    },
  );

  (
    Reminder as typeof Reminder & {
      associate: (models: DbInterface) => void;
    }
  ).associate = (models) => {
    Reminder.belongsTo(models.Member, {
      foreignKey: "memberId",
      as: "member",
      onDelete: "CASCADE",
    });
  };

  return Reminder;
};
