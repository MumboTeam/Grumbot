const { Member, Sequelize } = require("../models");
const config = require("../config");
const CooldownMap = require("./cooldownMap");
const formatPlaceholders = require("../utils/formatPlaceholders");

const cooldown = new CooldownMap();

// budget `exec`
const xpForLevel = new Function("x", `return ${config.xp.curve};`);

function levelForXp(xp) {
  if (xp < 0) return 0;

  // quick check for low xp
  if (xp < xpForLevel(1)) return 0;

  // find an upper bound
  let high = 1;
  while (xpForLevel(high) <= xp) {
    high *= 2;
  }

  // binary search between high/2 and high
  let low = Math.floor(high / 2);
  while (low < high) {
    const mid = Math.floor((low + high + 1) / 2);
    if (xpForLevel(mid) <= xp) low = mid;
    else high = mid - 1;
  }

  return low;
}

async function getRank(xp) {
  const higherRankedCount = await Member.count({
    where: { xp: { [Sequelize.Op.gt]: xp } },
  });

  return higherRankedCount + 1;
}

async function awardXp(guildMember, amount) {
  const [member] = await Member.findOrCreate({
    where: { id: guildMember.id },
    defaults: {
      username: guildMember.user.username,
      displayname: guildMember.displayName,
      nickname: guildMember.nickname,
      avatar: guildMember.displayAvatarURL(),
      color: guildMember.displayColor,
      inServer: true,
    },
  });

  const newXp = member.xp + amount;
  const newLevel = levelForXp(newXp);
  const leveledUp = newLevel > levelForXp(member.xp);

  member.update({
    xp: newXp,
    username: guildMember.user.username,
    displayname: guildMember.displayName,
    nickname: guildMember.nickname,
    avatar: guildMember.displayAvatarURL(),
    color: guildMember.displayColor,
    inServer: true,
  });

  return { leveledUp, newLevel };
}

module.exports = {
  async onMessage(message) {
    if (cooldown.onCooldown(message.author.id)) {
      return;
    }

    const { leveledUp, newLevel } = await awardXp(
      message.member,
      Math.floor(
        Math.random() * (config.xp.awardMax - config.xp.awardMin + 1) +
          config.xp.awardMin
      )
    );
    cooldown.set(message.author.id, config.xp.cooldown * 1000);

    if (leveledUp) {
      message.reply(
        formatPlaceholders(config.xp.levelUpMessage, {
          user: message.author,
          level: newLevel,
        })
      );
    }
  },
  xpForLevel,
  levelForXp,
  getRank,
  awardXp,
};
