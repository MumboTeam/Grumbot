import db from "../models/index.js";
import fs from "fs";
import path from "path";

const { sequelize, Member, Case } = db;

let logs = [];
try {
  const raw = fs.readFileSync(
    path.join(process.cwd(), "import data/modlogs.json"),
    "utf8",
  );
  logs = JSON.parse(raw).logs;

  (async () => {
    await sequelize.authenticate();
    await sequelize.sync({ force: true });

    for (const log of logs) {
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
        context: "Discord",
        createdAt: new Date(log.createdAt + " GMT+0100"),
      });
    }
    process.exit(0);
  })().catch((err) => {
    console.error(err);
    process.exit(1);
  });
} catch (e) {
  console.log("modlogs.json not found, skipping.", e);
}
