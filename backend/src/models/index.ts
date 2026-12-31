import { Sequelize, Model, ModelStatic } from "sequelize";
import sequelize from "../db.js";
import floodgateSequelize from "../floodgateDb.js";
import ApiKeyDef, { ApiKeyInstance } from "./apiKey.js";
import CaseDef, { CaseInstance } from "./case.js";
import LinkedPlayerDef, { LinkedPlayerInstance } from "./linkedPlayer.js";
import McCodeDef, { McCodeInstance } from "./mcCode.js";
import MemberDef, { MemberInstance } from "./member.js";
import MembershipSnapshotDef, {
  MembershipSnapshotInstance,
} from "./membershipSnapshot.js";
import BuildShareDef, { BuildShareInstance } from "./buildShare.js";
import DailyCommandStatsDef, {
  DailyCommandStatsInstance,
} from "./dailyCommandStats.js";
import DailyServerStatsDef, {
  DailyServerStatsInstance,
} from "./dailyServerStats.js";
import DailyVoiceStatsDef, {
  DailyVoiceStatsInstance,
} from "./dailyVoiceStats.js";
import MessageStatsDef, { MessageStatsInstance } from "./messageStats.js";
import SessionDef, { SessionInstance } from "./session.js";
import SubscriptionDef, { SubscriptionInstance } from "./subscription.js";
import XpMultiplierDef, { XpMultiplierInstance } from "./xpMultiplier.js";
import XpSnapshotDef, { XpSnapshotInstance } from "./xpSnapshot.js";
import ReminderDef, { ReminderInstance } from "./reminder.js";
import ShortUrlDef, { ShortUrlInstance } from "./shortUrl.js";

export interface DbInterface {
  sequelize: Sequelize;
  floodgateSequelize: Sequelize;
  Sequelize: typeof Sequelize;
  ApiKey: ModelStatic<ApiKeyInstance>;
  Case: ModelStatic<CaseInstance>;
  LinkedPlayer: ModelStatic<LinkedPlayerInstance>;
  McCode: ModelStatic<McCodeInstance>;
  Member: ModelStatic<MemberInstance>;
  MembershipSnapshot: ModelStatic<MembershipSnapshotInstance>;
  BuildShare: ModelStatic<BuildShareInstance>;
  DailyCommandStats: ModelStatic<DailyCommandStatsInstance>;
  DailyServerStats: ModelStatic<DailyServerStatsInstance>;
  DailyVoiceStats: ModelStatic<DailyVoiceStatsInstance>;
  MessageStats: ModelStatic<MessageStatsInstance>;
  Session: ModelStatic<SessionInstance>;
  Subscription: ModelStatic<SubscriptionInstance>;
  XpMultiplier: ModelStatic<XpMultiplierInstance>;
  XpSnapshot: ModelStatic<XpSnapshotInstance>;
  Reminder: ModelStatic<ReminderInstance>;
  ShortUrl: ModelStatic<ShortUrlInstance>;
}

const db = {} as DbInterface & Record<string, ModelStatic<Model>>;

const models = [
  ApiKeyDef,
  CaseDef,
  McCodeDef,
  MemberDef,
  MembershipSnapshotDef,
  BuildShareDef,
  DailyCommandStatsDef,
  DailyServerStatsDef,
  DailyVoiceStatsDef,
  MessageStatsDef,
  SessionDef,
  SubscriptionDef,
  XpMultiplierDef,
  XpSnapshotDef,
  ReminderDef,
  ShortUrlDef,
];

models.forEach((modelDef) => {
  const model = modelDef(sequelize);
  db[model.name] = model;
});

// Initialize LinkedPlayer with Floodgate DB
const linkedPlayerModel = LinkedPlayerDef(floodgateSequelize);
db[linkedPlayerModel.name] = linkedPlayerModel;

Object.keys(db).forEach((modelName) => {
  const model = db[modelName] as ModelStatic<Model> & {
    associate?: (models: DbInterface) => void;
  };
  if (model.associate) {
    model.associate(db);
  }
});

db.sequelize = sequelize;
db.floodgateSequelize = floodgateSequelize;
db.Sequelize = Sequelize;

export default db as DbInterface;
