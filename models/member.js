const { DataTypes } = require("sequelize");
const sequelize = require("../db");

const Member = sequelize.define(
  "Member",
  {
    id: { type: DataTypes.STRING, primaryKey: true },
    xp: { type: DataTypes.INTEGER, defaultValue: 0, allowNull: false },
    hidden: { type: DataTypes.BOOLEAN, defaultValue: false },
    javaId: { type: DataTypes.STRING },
    bedrockId: { type: DataTypes.STRING },
  },
  {
    timestamps: false,
  }
);

module.exports = Member;
