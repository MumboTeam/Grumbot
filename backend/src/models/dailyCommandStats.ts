import { Sequelize, DataTypes, Model, Optional } from "sequelize";

export interface DailyCommandStatsAttributes {
  date: string;
  commandName: string;
  count: number;
}

export type DailyCommandStatsCreationAttributes = Optional<
  DailyCommandStatsAttributes,
  "count"
>;

export interface DailyCommandStatsInstance
  extends
    Model<DailyCommandStatsAttributes, DailyCommandStatsCreationAttributes>,
    DailyCommandStatsAttributes {}

export default (sequelize: Sequelize) => {
  const DailyCommandStats = sequelize.define<DailyCommandStatsInstance>(
    "DailyCommandStats",
    {
      date: {
        type: DataTypes.DATEONLY,
        allowNull: false,
        primaryKey: true,
      },
      commandName: {
        type: DataTypes.STRING(64),
        allowNull: false,
        primaryKey: true,
      },
      count: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        defaultValue: 0,
      },
    },
    {
      timestamps: false,
      tableName: "DailyCommandStats",
    },
  );

  return DailyCommandStats;
};
