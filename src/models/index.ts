import { Sequelize, ModelStatic } from "sequelize";
import sequelize from "../db.js";
import ApiKeyDef, { ApiKeyInstance } from "./apiKey.js";
import CaseDef, { CaseInstance } from "./case.js";
import LinkedPlayerDef, { LinkedPlayerInstance } from "./linkedPlayer.js";
import McCodeDef, { McCodeInstance } from "./mcCode.js";
import MemberDef, { MemberInstance } from "./member.js";
import SessionDef, { SessionInstance } from "./session.js";
import SubscriptionDef, { SubscriptionInstance } from "./subscription.js";
import XpMultiplierDef, { XpMultiplierInstance } from "./xpMultiplier.js";

export interface DbInterface {
  sequelize: Sequelize;
  Sequelize: typeof Sequelize;
  ApiKey: ModelStatic<ApiKeyInstance>;
  Case: ModelStatic<CaseInstance>;
  LinkedPlayer: ModelStatic<LinkedPlayerInstance>;
  McCode: ModelStatic<McCodeInstance>;
  Member: ModelStatic<MemberInstance>;
  Session: ModelStatic<SessionInstance>;
  Subscription: ModelStatic<SubscriptionInstance>;
  XpMultiplier: ModelStatic<XpMultiplierInstance>;
}

const db = {} as DbInterface;

const models = [
  ApiKeyDef,
  CaseDef,
  LinkedPlayerDef,
  McCodeDef,
  MemberDef,
  SessionDef,
  SubscriptionDef,
  XpMultiplierDef,
];

models.forEach((modelDef) => {
  const model = modelDef(sequelize);
  (db as any)[model.name] = model;
});

Object.keys(db).forEach((modelName) => {
  if ((db as any)[modelName].associate) {
    (db as any)[modelName].associate(db);
  }
});

db.sequelize = sequelize;
db.Sequelize = Sequelize;

export default db as DbInterface;
