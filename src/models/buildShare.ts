import { Sequelize, DataTypes, Model, Optional } from "sequelize";

export interface BuildShareAttributes {
  messageId: string;
  memberId: string;
  imageUrls: string[];
  postedAt: Date;
  reactions: number;
}

type BuildShareCreationAttributes = Optional<BuildShareAttributes, "reactions">;

export interface BuildShareInstance
  extends
    Model<BuildShareAttributes, BuildShareCreationAttributes>,
    BuildShareAttributes {}

export default (sequelize: Sequelize) => {
  const BuildShare = sequelize.define<BuildShareInstance>(
    "BuildShare",
    {
      messageId: {
        type: DataTypes.STRING,
        primaryKey: true,
        allowNull: false,
      },
      memberId: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      imageUrls: {
        type: DataTypes.JSON,
        allowNull: false,
      },
      postedAt: {
        type: DataTypes.DATE,
        allowNull: false,
      },
      reactions: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        defaultValue: 0,
      },
    },
    {
      timestamps: false,
      indexes: [
        { fields: ["memberId"] },
        { fields: ["postedAt"] },
        { fields: ["reactions"] },
      ],
    },
  );

  return BuildShare;
};
