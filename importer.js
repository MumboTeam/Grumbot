const sequelize = require("./db");
const Member = require("./models/member");
const Case = require("./models/case");

const { logs } = require("./modlogs.json");

(async () => {
  await sequelize.authenticate();
  await sequelize.sync({ force: true });

  let i = 1;
  for (let log of logs) {
    if (!(await Member.findOne({ where: { id: log.user.id } }))) {
      Member.create({
        id: log.user.id,
        username: log.user.username,
        avatar: log.user.avatarURL,
      });
    }
    if (!(await Member.findOne({ where: { id: log.mod.id } }))) {
      Member.create({
        id: log.mod.id,
        username: log.mod.username,
        avatar: log.mod.avatarURL,
      });
    }

    Case.create({
      id: log.caseNum,
      memberId: log.user.id,
      moderatorId: log.mod.id,
      action: log.type,
      length: log.limit ? log.limit * 60000 : null, //Convert minutes to millis
      reason: log.reason,
      createdAt: new Date(log.createdAt + " GMT+0100"),
    });
  }
})();
