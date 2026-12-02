import type { MemberInstance } from "./member.js";
import type { DbInterface } from "./index.js";
import { Sequelize, DataTypes, Model, Optional } from "sequelize";

export interface ShortUrlAttributes {
  code: string;
  url: string;
  creatorId: string;
  clicks: number;
}

type ShortUrlCreationAttributes = Optional<ShortUrlAttributes, "clicks">;

export interface ShortUrlInstance
  extends
    Model<ShortUrlAttributes, ShortUrlCreationAttributes>,
    ShortUrlAttributes {
  creator?: MemberInstance;
  associate?: (models: DbInterface) => void;
}

export default (sequelize: Sequelize) => {
  const ShortUrl = sequelize.define<ShortUrlInstance>("ShortUrl", {
    code: {
      type: DataTypes.STRING,
      primaryKey: true,
      allowNull: false,
    },
    url: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    creatorId: {
      type: DataTypes.STRING,
      allowNull: false,
      references: { model: "Members", key: "id" },
    },
    clicks: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
  });

  (
    ShortUrl as typeof ShortUrl & {
      associate: (models: DbInterface) => void;
    }
  ).associate = (models) => {
    ShortUrl.belongsTo(models.Member, {
      foreignKey: "creatorId",
      as: "creator",
      targetKey: "id",
    });
  };

  return ShortUrl;
};
