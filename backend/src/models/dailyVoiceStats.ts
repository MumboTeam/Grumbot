import { Sequelize, DataTypes, Model, Optional } from "sequelize";

export interface DailyVoiceStatsAttributes {
  date: string;
  channelId: string;
  channelName: string;
  memberSeconds: number;
  peakConcurrent: number;
}

export type DailyVoiceStatsCreationAttributes = Optional<
  DailyVoiceStatsAttributes,
  "memberSeconds" | "peakConcurrent"
>;

export interface DailyVoiceStatsInstance
  extends
    Model<DailyVoiceStatsAttributes, DailyVoiceStatsCreationAttributes>,
    DailyVoiceStatsAttributes {}

export default (sequelize: Sequelize) => {
  const DailyVoiceStats = sequelize.define<DailyVoiceStatsInstance>(
    "DailyVoiceStats",
    {
      date: {
        type: DataTypes.DATEONLY,
        allowNull: false,
        primaryKey: true,
      },
      channelId: {
        type: DataTypes.STRING,
        allowNull: false,
        primaryKey: true,
      },
      channelName: {
        type: DataTypes.STRING(100),
        allowNull: false,
      },
      memberSeconds: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        defaultValue: 0,
      },
      peakConcurrent: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        defaultValue: 0,
      },
    },
    {
      timestamps: false,
      tableName: "DailyVoiceStats",
    },
  );

  return DailyVoiceStats;
};
