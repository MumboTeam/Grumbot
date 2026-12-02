import { Sequelize, DataTypes, Model } from "sequelize";

export interface MessageStatsAttributes {
  memberId: string;
  hour: Date;
  count: number;
}

export interface MessageStatsInstance
  extends
    Model<MessageStatsAttributes, MessageStatsAttributes>,
    MessageStatsAttributes {}

export default (sequelize: Sequelize) => {
  const MessageStats = sequelize.define<MessageStatsInstance>(
    "MessageStats",
    {
      memberId: {
        type: DataTypes.STRING,
        allowNull: false,
        primaryKey: true,
      },
      hour: {
        type: DataTypes.DATE,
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
    },
  );

  return MessageStats;
};
