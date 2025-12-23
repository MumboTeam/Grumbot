module.exports = (sequelize, DataTypes) => {
  const LinkedPlayer = sequelize.define(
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
