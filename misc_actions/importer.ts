import db from "../models/index.js";
import modlogs from "./modlogs.json" with { type: "json" };

// If "with { type: 'json' }" is not supported by standard yet in the setup, 
// using simple require or fs read is alternative, but TS with resolveJsonModule allows import.
// However, in ESM + NodeNext, JSON import assertions might be needed or just default import if TS handles it.
// Node 22 supports import attributes `with { type: "json" }`.

const { sequelize, Member, Case } = db;
const logs = (modlogs as any).logs;

(async () => {
  await sequelize.authenticate();
  await sequelize.sync({ force: true });

  let i = 1;
  for (let log of logs) {
    if (!(await Member.findByPk(log.user.id))) {
      await Member.create({
        id: log.user.id,
        username: log.user.username,
        avatar: log.user.avatarURL,
      });
    }
    if (!(await Member.findByPk(log.mod.id))) {
      await Member.create({
        id: log.mod.id,
        username: log.mod.username,
        avatar: log.mod.avatarURL,
      });
    }

    await Case.create({
      id: log.caseNum,
      memberId: log.user.id,
      moderatorId: log.mod.id,
      action: log.type,
      length: log.limit ? log.limit * 60000 : undefined, //Convert minutes to millis
      reason: log.reason,
      createdAt: new Date(log.createdAt + " GMT+0100"),
    });
  }
  process.exit(0);
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
