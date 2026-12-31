import { Sequelize, DataTypes, Model, Optional } from "sequelize";

export interface DailyServerStatsAttributes {
  date: string;
  memberJoins: number;
  memberLeaves: number;
  messageEdits: number;
  messageDeletes: number;
  levelUps: number;
  vcPeakConcurrent: number;
  vcPeakAt: Date | null;
}

export type DailyServerStatsCreationAttributes = Optional<
  DailyServerStatsAttributes,
  | "memberJoins"
  | "memberLeaves"
  | "messageEdits"
  | "messageDeletes"
  | "levelUps"
  | "vcPeakConcurrent"
  | "vcPeakAt"
>;

export interface DailyServerStatsInstance
  extends
    Model<DailyServerStatsAttributes, DailyServerStatsCreationAttributes>,
    DailyServerStatsAttributes {}

export default (sequelize: Sequelize) => {
  const DailyServerStats = sequelize.define<DailyServerStatsInstance>(
    "DailyServerStats",
    {
      date: {
        type: DataTypes.DATEONLY,
        allowNull: false,
        primaryKey: true,
      },
      memberJoins: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        defaultValue: 0,
      },
      memberLeaves: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        defaultValue: 0,
      },
      messageEdits: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        defaultValue: 0,
      },
      messageDeletes: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        defaultValue: 0,
      },
      levelUps: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        defaultValue: 0,
      },
      vcPeakConcurrent: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        defaultValue: 0,
      },
      vcPeakAt: {
        type: DataTypes.DATE,
        allowNull: true,
        defaultValue: null,
      },
    },
    {
      timestamps: false,
      tableName: "DailyServerStats",
    },
  );

  return DailyServerStats;
};
