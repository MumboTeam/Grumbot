import { Sequelize, DataTypes, Model, Optional } from "sequelize";

export interface LinkedPlayerAttributes {
  bedrockId: Buffer; // BINARY(16)
  javaUniqueId: Buffer; // BINARY(16)
  javaUsername: string;
}

interface LinkedPlayerCreationAttributes extends Optional<LinkedPlayerAttributes, never> {}

export interface LinkedPlayerInstance extends Model<LinkedPlayerAttributes, LinkedPlayerCreationAttributes>, LinkedPlayerAttributes {}

export default (sequelize: Sequelize) => {
  const LinkedPlayer = sequelize.define<LinkedPlayerInstance>(
    "LinkedPlayer",
    {
      bedrockId: {
        type: "BINARY(16)",
        primaryKey: true,
        allowNull: false,
      },
      javaUniqueId: {
        type: "BINARY(16)",
        allowNull: false,
      },
      javaUsername: {
        type: DataTypes.STRING(16),
        allowNull: false,
      },
    },
    {
      tableName: "LinkedPlayers",
      timestamps: false,
    }
  );
  return LinkedPlayer;
};
