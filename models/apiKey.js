const { DataTypes } = require("sequelize");

module.exports = (sequelize) => {
  const ApiKey = sequelize.define("ApiKey", {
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
  });

  ApiKey.associate = (models) => {
    ApiKey.belongsTo(models.Member, {
      foreignKey: "memberId",
      targetKey: "id",
    });
  };

  return ApiKey;
};
