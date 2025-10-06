const { DataTypes } = require("sequelize");
const sequelize = require("../db");

const Member = sequelize.define(
  "Member",
  {
    id: { type: DataTypes.STRING, primaryKey: true },
    username: { type: DataTypes.STRING, allowNull: false },
    displayname: { type: DataTypes.STRING },
    nickname: { type: DataTypes.STRING },
    avatar: { type: DataTypes.STRING },
    color: { type: DataTypes.INTEGER, defaultValue: parseInt(0x50545A) },
    xp: { type: DataTypes.INTEGER, defaultValue: 0 },
    lbHidden: { type: DataTypes.BOOLEAN, defaultValue: false },
    javaId: { type: DataTypes.STRING },
    bedrockId: { type: DataTypes.STRING },
  },
  {
    timestamps: false,
  }
);

module.exports = Member;
