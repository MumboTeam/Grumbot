import { Sequelize, DataTypes, Model, Optional } from "sequelize";

export interface SubscriptionAttributes {
    channelId: string;
    expiresAt: Date;
}

interface SubscriptionCreationAttributes extends Optional<SubscriptionAttributes, "expiresAt"> {}

// define class/interface merge
export interface SubscriptionInstance extends Model<SubscriptionAttributes, SubscriptionCreationAttributes>, SubscriptionAttributes {}

export default (sequelize: Sequelize) => {
  const Subscription = sequelize.define<SubscriptionInstance>(
    "Subscription",
    {
      channelId: {
        type: DataTypes.STRING,
        primaryKey: true,
      },

      expiresAt: {
        type: DataTypes.DATE,
        allowNull: false,
      },
    },
    {
      timestamps: false,
    }
  );
  return Subscription;
};
