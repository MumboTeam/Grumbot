import type { MemberInstance } from "./member.js";
import type { DbInterface } from "./index.js";
import { Sequelize, DataTypes, Model, Optional } from "sequelize";

export interface SessionAttributes {
  id: string;
  accessToken: string;
  refreshToken: string;
  expiresAt: Date;
  memberId: string;
  createdAt?: Date;
  updatedAt?: Date;
}

type SessionCreationAttributes = Optional<SessionAttributes, "id">;

export interface SessionInstance
  extends
    Model<SessionAttributes, SessionCreationAttributes>,
    SessionAttributes {
  member?: MemberInstance;

  associate?: (models: DbInterface) => void;
}

export default (sequelize: Sequelize) => {
  const Session = sequelize.define<SessionInstance>("Session", {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
      allowNull: false,
    },
    accessToken: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    refreshToken: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    expiresAt: {
      type: DataTypes.DATE,
      allowNull: false,
    },
    memberId: {
      type: DataTypes.STRING,
      allowNull: false,
    },
  });

  (
    Session as typeof Session & {
      associate: (models: DbInterface) => void;
    }
  ).associate = (models) => {
    Session.belongsTo(models.Member, {
      foreignKey: "memberId",
      targetKey: "id",
      onDelete: "CASCADE",
    });
  };

  return Session;
};
