module.exports = (sequelize, DataTypes) => {
  const Member = sequelize.define(
    "Member",
    {
      id: { type: DataTypes.STRING, primaryKey: true },
      username: { type: DataTypes.STRING, allowNull: false },
      displayname: { type: DataTypes.STRING },
      nickname: { type: DataTypes.STRING },
      avatar: { type: DataTypes.STRING },
      color: { type: DataTypes.INTEGER, defaultValue: parseInt(0x50545a) },
      xp: { type: DataTypes.INTEGER, defaultValue: 0 },
      lbHidden: { type: DataTypes.BOOLEAN, defaultValue: false },
      javaId: { type: DataTypes.STRING },
      javaUsername: { type: DataTypes.STRING(16), allowNull: true },
      bedrockId: { type: DataTypes.STRING },
      bedrockUsername: { type: DataTypes.STRING(16), allowNull: true },
      spooncraft: { type: DataTypes.BOOLEAN, defaultValue: false },
    },
    {
      timestamps: false,
      indexes: [
        {
          unique: false,
          fields: ["xp"],
        },
      ],
    }
  );

  Member.associate = (models) => {
    Member.hasMany(models.Case, { foreignKey: "memberId", as: "cases" });
    Member.hasMany(models.Case, {
      foreignKey: "moderatorId",
      as: "moderatedCases",
    });

    Member.hasMany(models.McCase, { foreignKey: "memberId", as: "mcCases" });
    Member.hasMany(models.McCase, {
      foreignKey: "moderatorId",
      as: "moderatedMcCases",
    });
  };

  return Member;
};
