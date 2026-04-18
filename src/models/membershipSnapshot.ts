import { Sequelize, DataTypes, Model } from "sequelize";

export interface MembershipSnapshotAttributes {
  timestamp: Date;
  count: number;
}

export interface MembershipSnapshotInstance
  extends
    Model<MembershipSnapshotAttributes, MembershipSnapshotAttributes>,
    MembershipSnapshotAttributes {}

export default (sequelize: Sequelize) => {
  const MembershipSnapshot = sequelize.define<MembershipSnapshotInstance>(
    "MembershipSnapshot",
    {
      timestamp: { type: DataTypes.DATE, allowNull: false, primaryKey: true },
      count: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    },
    {
      timestamps: false,
    },
  );

  return MembershipSnapshot;
};
