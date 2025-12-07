const { Member } = require("../models");
const { xpCurve } = require("../config.json");
const CooldownMap = require("./cooldownMap");

const cooldown = new CooldownMap();

// budget `exec`
const xpForLevel = new Function("x", `return ${xpCurve};`);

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

async function awardXp(user, amount) {
  const [member] = await Member.findOrCreate({
    where: { id: user.id },
  });

  const newXp = member.xp + amount;
  const newLevel = levelForXp(newXp);
  const leveledUp = newLevel > levelForXp(member.xp);

  await member.update({ xp: newXp });

  return { leveledUp, newLevel };
}

module.exports = {
  async onMessage(message) {
    console.log("Message that is ellgible for xp was sent!")
    if (cooldown.onCooldown(message.author.id)) {
      console.log("User is on cooldown 😔")
      return;
    };

    const { leveledUp, newLevel } = await awardXp(message.author, 1);
    cooldown.set(message.author.id, 60 * 1000);
    console.log("Added xp to user!")
  },
};
