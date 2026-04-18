import { Sequelize, DataTypes, Model } from "sequelize";

export interface XpSnapshotAttributes {
  memberId: string;
  timestamp: Date;
  xp: number;
}

export interface XpSnapshotInstance
  extends
    Model<XpSnapshotAttributes, XpSnapshotAttributes>,
    XpSnapshotAttributes {}

export default (sequelize: Sequelize) => {
  const XpSnapshot = sequelize.define<XpSnapshotInstance>(
    "XpSnapshot",
    {
      memberId: { type: DataTypes.STRING, allowNull: false, primaryKey: true },
      timestamp: { type: DataTypes.DATE, allowNull: false, primaryKey: true },
      xp: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    },
    {
      timestamps: false,
    },
  );

  return XpSnapshot;
};
