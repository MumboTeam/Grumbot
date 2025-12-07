module.exports = (sequelize, DataTypes) => {
  const Case = sequelize.define(
    "Case",
    {
      id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
      memberId: {
        type: DataTypes.STRING,
        allowNull: false,
        references: { model: "Members", key: "id" },
      },
      moderatorId: {
        type: DataTypes.STRING,
        allowNull: true,
        references: { model: "Members", key: "id" },
      },
      action: {
        type: DataTypes.STRING,
        allowNull: false,
        validate: {
          isIn: [["Verbal", "Warn", "Mute", "Unmute", "Kick", "Ban", "Unban"]],
        },
      },
      length: { type: DataTypes.INTEGER },
      reason: { type: DataTypes.TEXT },
      notebookMsgId: { type: DataTypes.STRING },
      createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    },
    {
      timestamps: false,
    }
  );

  Case.associate = (models) => {
    Case.belongsTo(models.Member, {
      foreignKey: "memberId",
      as: "member",
      onDelete: "CASCADE",
    });
    Case.belongsTo(models.Member, {
      foreignKey: "moderatorId",
      as: "moderator",
      onDelete: "SET NULL",
    });
  };

  return Case;
};
