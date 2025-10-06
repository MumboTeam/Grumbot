const { DataTypes } = require("sequelize");
const sequelize = require("../db");

const Case = sequelize.define(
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
      allowNull: false,
      references: { model: "Members", key: "id" },
    },
    action: { type: DataTypes.STRING, allowNull: false },
    length: { type: DataTypes.INTEGER },
    reason: { type: DataTypes.TEXT },
    notebookMsgId: { type: DataTypes.STRING },
    createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  },
  {
    timestamps: false,
  }
);

module.exports = Case;
