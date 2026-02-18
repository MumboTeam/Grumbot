import { Sequelize, DataTypes, Model, Optional } from "sequelize";

export interface SubscriptionAttributes {
  channelId: string;
  channelName?: string;
  expiresAt: Date;
}

type SubscriptionCreationAttributes = Optional<
  SubscriptionAttributes,
  "expiresAt"
>;

export interface SubscriptionInstance
  extends
    Model<SubscriptionAttributes, SubscriptionCreationAttributes>,
    SubscriptionAttributes {}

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
      channelName: {
        type: DataTypes.STRING,
        allowNull: true,
      },
    },
    {
      timestamps: false,
    },
  );
  return Subscription;
};
