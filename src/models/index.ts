import { Sequelize, ModelStatic } from "sequelize";
import sequelize from "../db.js";
import floodgateSequelize from "../floodgateDb.js";
import ApiKeyDef, { ApiKeyInstance } from "./apiKey.js";
import CaseDef, { CaseInstance } from "./case.js";
import LinkedPlayerDef, { LinkedPlayerInstance } from "./linkedPlayer.js";
import McCodeDef, { McCodeInstance } from "./mcCode.js";
import MemberDef, { MemberInstance } from "./member.js";
import SessionDef, { SessionInstance } from "./session.js";
import SubscriptionDef, { SubscriptionInstance } from "./subscription.js";
import XpMultiplierDef, { XpMultiplierInstance } from "./xpMultiplier.js";
import ReminderDef, { ReminderInstance } from "./reminder.js";

export interface DbInterface {
  sequelize: Sequelize;
  floodgateSequelize: Sequelize;
  Sequelize: typeof Sequelize;
  ApiKey: ModelStatic<ApiKeyInstance>;
  Case: ModelStatic<CaseInstance>;
  LinkedPlayer: ModelStatic<LinkedPlayerInstance>;
  McCode: ModelStatic<McCodeInstance>;
  Member: ModelStatic<MemberInstance>;
  Session: ModelStatic<SessionInstance>;
  Subscription: ModelStatic<SubscriptionInstance>;
  XpMultiplier: ModelStatic<XpMultiplierInstance>;
  Reminder: ModelStatic<ReminderInstance>;
}

const db = {} as DbInterface;

const models = [
  ApiKeyDef,
  CaseDef,
  McCodeDef,
  MemberDef,
  SessionDef,
  SubscriptionDef,
  XpMultiplierDef,
  ReminderDef,
];

models.forEach((modelDef) => {
  const model = modelDef(sequelize);
  (db as any)[model.name] = model;
});

// Initialize LinkedPlayer with Floodgate DB
const linkedPlayerModel = LinkedPlayerDef(floodgateSequelize);
(db as any)[linkedPlayerModel.name] = linkedPlayerModel;

Object.keys(db).forEach((modelName) => {
  if ((db as any)[modelName].associate) {
    (db as any)[modelName].associate(db);
  }
});

db.sequelize = sequelize;
db.floodgateSequelize = floodgateSequelize;
db.Sequelize = Sequelize;

export default db as DbInterface;
