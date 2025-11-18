const { DataTypes } = require("sequelize");
const sequelize = require("../db");

const Subscription = sequelize.define(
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

module.exports = Subscription;
