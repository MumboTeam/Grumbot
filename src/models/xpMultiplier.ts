import { DataTypes, Model, Sequelize } from "sequelize";

export interface XpMultiplierAttributes {
  targetId: string;
  type: "global" | "role" | "channel";
  value: number;
}

export interface XpMultiplierInstance
  extends Model<XpMultiplierAttributes>,
    XpMultiplierAttributes {}

export default (sequelize: Sequelize) => {
  const XpMultiplier = sequelize.define<XpMultiplierInstance>("XpMultiplier", {
    targetId: {
      type: DataTypes.STRING,
      primaryKey: true,
    },
    type: {
      type: DataTypes.ENUM("global", "role", "channel"),
      allowNull: false,
    },
    value: {
      type: DataTypes.FLOAT,
      allowNull: false,
    },
  });

  return XpMultiplier;
};
