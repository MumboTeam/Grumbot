import db from "../models/index.js";

// Membership: one snapshot/hour for 7 days
// XP: 10 random members, an hourly snapshot for 7 days with gaps
// Messages: same members, random hourly message counts

const HOUR = 60 * 60 * 1000;
const HOURS = 3 * 7 * 24;

function floorHour(d: Date): Date {
  return new Date(Math.floor(d.getTime() / HOUR) * HOUR);
}

async function run() {
  try {
    await db.sequelize.authenticate();
    console.log("Database connected.");
    const allMembers = await db.Member.findAll({
      attributes: ["id"],
      limit: 200,
    });

    if (allMembers.length === 0) {
      console.error("No members in the database");
      process.exit(1);
    }

    const shuffled = [...allMembers].sort(() => Math.random() - 0.5);
    const members = shuffled.slice(0, Math.min(10, shuffled.length));
    const memberIds = members.map((m) => m.id);
    console.log(
      `Seeding data for ${memberIds.length} members: ${memberIds.join(", ")}`,
    );

    const now = floorHour(new Date());
    const startTime = now.getTime() - HOURS * HOUR;

    console.log("Seeding MembershipSnapshot...");
    const membershipRows = [];
    let count = 400;
    for (let h = 0; h < HOURS; h++) {
      const ts = new Date(startTime + h * HOUR);
      count += Math.round((Math.random() - 0.48) * 3);
      if (count < 200) count = 200;
      membershipRows.push({ timestamp: ts, count });
    }

    await db.MembershipSnapshot.bulkCreate(membershipRows, {
      ignoreDuplicates: true,
    });
    console.log(`  Inserted ${membershipRows.length} membership snapshots.`);

    // Give each member a unique activity profile to create varied, realistic graphs
    const memberProfiles: Record<
      string,
      { xp: number; xpMult: number; msgMult: number; activeProb: number }
    > = {};
    for (const id of memberIds) {
      memberProfiles[id] = {
        xp: Math.floor(Math.random() * 50000) + 500, // wider starting XP range
        xpMult: 0.1 + Math.random() * 3.0, // some people gain very little, some a lot
        msgMult: 0.1 + Math.random() * 3.0,
        activeProb: 0.05 + Math.random() * 0.9, // 5% to 95% active chance per hour
      };
    }

    // XP snapshots
    console.log("Seeding XpSnapshot...");
    const xpRows: { memberId: string; timestamp: Date; xp: number }[] = [];
    for (let h = 0; h < HOURS; h++) {
      const ts = new Date(startTime + h * HOUR);
      for (const id of memberIds) {
        const profile = memberProfiles[id];
        if (Math.random() > profile.activeProb) continue; // simulate inactivity -> gap in DB

        // earn some XP with occasional bursts
        const baseGain = Math.random() < 0.1 ? 2000 : 500; // 10% chance of burst
        profile.xp += Math.floor(Math.random() * baseGain * profile.xpMult);
        xpRows.push({ memberId: id, timestamp: ts, xp: profile.xp });
      }
    }

    await db.XpSnapshot.bulkCreate(xpRows, { ignoreDuplicates: true });
    console.log(`  Inserted ${xpRows.length} XP snapshots.`);

    // Message stats
    console.log("Seeding MessageStats...");
    const msgRows: { memberId: string; hour: Date; count: number }[] = [];
    for (let h = 0; h < HOURS; h++) {
      const ts = new Date(startTime + h * HOUR);
      for (const id of memberIds) {
        const profile = memberProfiles[id];
        if (Math.random() > profile.activeProb) continue;

        const baseMsgs = Math.random() < 0.1 ? 100 : 30; // 10% chance of burst
        const msgs = Math.floor(Math.random() * baseMsgs * profile.msgMult) + 1;
        msgRows.push({ memberId: id, hour: ts, count: msgs });
      }
    }

    await db.MessageStats.bulkCreate(msgRows, { ignoreDuplicates: true });
    console.log(`  Inserted ${msgRows.length} message stat rows.`);

    console.log("\nDone!");

    process.exit(0);
  } catch (error) {
    console.error("Error:", error);
    process.exit(1);
  }
}

run();
