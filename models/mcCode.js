module.exports = (sequelize, DataTypes) => {
  const McCode = sequelize.define(
    "McCode",
    {
      code: {
        type: DataTypes.CHAR(4),
        primaryKey: true,
      },
      username: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      javaId: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      bedrockId: {
        type: DataTypes.STRING,
        allowNull: false,
      },
    },
    {
      updatedAt: false,
    }
  );
  return McCode;
};
