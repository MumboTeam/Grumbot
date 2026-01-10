import { Sequelize, ModelStatic } from "sequelize";
import sequelize from "../db.js";
import ApiKeyDef, { ApiKeyInstance } from "./apiKey.js";
import CaseDef, { CaseInstance } from "./case.js";
import LinkedPlayerDef, { LinkedPlayerInstance } from "./linkedPlayer.js";
import McCaseDef, { McCaseInstance } from "./mcCase.js";
import McCodeDef, { McCodeInstance } from "./mcCode.js";
import MemberDef, { MemberInstance } from "./member.js";
import SessionDef, { SessionInstance } from "./session.js";
import SubscriptionDef, { SubscriptionInstance } from "./subscription.js";

export interface DbInterface {
  sequelize: Sequelize;
  Sequelize: typeof Sequelize;
  ApiKey: ModelStatic<ApiKeyInstance>;
  Case: ModelStatic<CaseInstance>;
  LinkedPlayer: ModelStatic<LinkedPlayerInstance>;
  McCase: ModelStatic<McCaseInstance>;
  McCode: ModelStatic<McCodeInstance>;
  Member: ModelStatic<MemberInstance>;
  Session: ModelStatic<SessionInstance>;
  Subscription: ModelStatic<SubscriptionInstance>;
}

const db = {} as DbInterface;

const models = [
  ApiKeyDef,
  CaseDef,
  LinkedPlayerDef,
  McCaseDef,
  McCodeDef,
  MemberDef,
  SessionDef,
  SubscriptionDef,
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
