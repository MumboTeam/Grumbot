import type { MemberInstance } from "./member.js";
import type { DbInterface } from "./index.js";
import { Sequelize, DataTypes, Model, Optional } from "sequelize";

export interface ApiKeyAttributes {
  key: string;
  comment: string | null;
  memberId: string;
}

interface ApiKeyCreationAttributes extends Optional<ApiKeyAttributes, "comment"> {}

export interface ApiKeyInstance extends Model<ApiKeyAttributes, ApiKeyCreationAttributes>, ApiKeyAttributes {
    member?: MemberInstance;
    
    associate?: (models: DbInterface) => void;
}

export default (sequelize: Sequelize) => {
  const ApiKey = sequelize.define<ApiKeyInstance>(
    "ApiKey",
    {
      key: {
        type: DataTypes.STRING,
        primaryKey: true,
        allowNull: false,
      },
      comment: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      memberId: {
        type: DataTypes.STRING,
        allowNull: false,
      },
    }
  );

  (ApiKey as any).associate = (models: DbInterface) => {
    ApiKey.belongsTo(models.Member, {
      foreignKey: "memberId",
      targetKey: "id",
    });
  };

  return ApiKey;
};
