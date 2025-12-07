module.exports = (sequelize, DataTypes) => {
  const McCase = sequelize.define(
    "McCase",
    {
      id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
      memberId: {
        type: DataTypes.STRING,
        allowNull: false,
        references: { model: "Members", key: "id" },
      },
      moderatorId: {
        type: DataTypes.STRING,
        references: { model: "Members", key: "id" },
      },
      action: {
        type: DataTypes.STRING,
        allowNull: false,
        validate: { isIn: [["Verbal", "Warn", "Mute", "Unmute", "Ban"]] },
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

  McCase.associate = (models) => {
    McCase.belongsTo(models.Member, {
      foreignKey: "memberId",
      as: "member",
      onDelete: "CASCADE",
    });
    McCase.belongsTo(models.Member, {
      foreignKey: "moderatorId",
      as: "moderator",
      onDelete: "SET NULL",
    });
  };
  return McCase;
};
