const { DataTypes } = require("sequelize");
const sequelize = require("../db");

const Case = sequelize.define(
  "Case",
  {
    caseId: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    userId: { type: DataTypes.STRING, allowNull: false },
    moderatorId: { type: DataTypes.STRING, allowNull: false },
    action: { type: DataTypes.STRING, allowNull: false },
    length: { type: DataTypes.STRING },
    reason: { type: DataTypes.TEXT },
    notebook: { type: DataTypes.STRING, allowNull: false },
    createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  },
  {
    timestamps: false,
  }
);

module.exports = Case;
