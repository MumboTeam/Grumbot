import { Sequelize, DataTypes, Model, Optional } from "sequelize";

export interface McCodeAttributes {
  code: string;
  username: string;
  javaId: string | null;
  bedrockId: string | null;
  createdAt?: Date;
}

type McCodeCreationAttributes = Optional<
  McCodeAttributes,
  "javaId" | "bedrockId" | "createdAt"
>;

export interface McCodeInstance
  extends Model<McCodeAttributes, McCodeCreationAttributes>,
    McCodeAttributes {}

export default (sequelize: Sequelize) => {
  const McCode = sequelize.define<McCodeInstance>(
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
        allowNull: true,
      },
      bedrockId: {
        type: DataTypes.STRING,
        allowNull: true,
      },
    },
    {
      updatedAt: false,
    }
  );
  return McCode;
};
