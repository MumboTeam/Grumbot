import db from "../models/index.js";

// Membership: one snapshot/hour for 7 days
// XP: 10 random members, an hourly snapshot for 7 days with gaps
// Messages: same members, random hourly message counts

const HOUR = 60 * 60 * 1000;
const HOURS = 7 * 24;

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

    await db.MembershipSnapshot.bulkCreate(membershipRows);
    console.log(`  Inserted ${membershipRows.length} membership snapshots.`);

    // XP snapshots
    // Give each member a random starting XP and increment it each hour
    // Skip ~30% of hours per member to create gaps
    console.log("Seeding XpSnapshot...");
    const xpRows: { memberId: string; timestamp: Date; xp: number }[] = [];
    const memberXp: Record<string, number> = {};
    for (const id of memberIds) {
      memberXp[id] = Math.floor(Math.random() * 5000) + 500;
    }

    for (let h = 0; h < HOURS; h++) {
      const ts = new Date(startTime + h * HOUR);
      for (const id of memberIds) {
        if (Math.random() < 0.3) continue; // simulate inactivity -> gap in DB
        memberXp[id] += Math.floor(Math.random() * 500); // earn some XP
        xpRows.push({ memberId: id, timestamp: ts, xp: memberXp[id] });
      }
    }

    await db.XpSnapshot.bulkCreate(xpRows);
    console.log(`  Inserted ${xpRows.length} XP snapshots.`);

    // Message stats
    console.log("Seeding MessageStats...");
    const msgRows: { memberId: string; hour: Date; count: number }[] = [];
    for (let h = 0; h < HOURS; h++) {
      const ts = new Date(startTime + h * HOUR);
      for (const id of memberIds) {
        // Some hours members are quiet
        if (Math.random() < 0.4) continue;
        const msgs = Math.floor(Math.random() * 30) + 1;
        msgRows.push({ memberId: id, hour: ts, count: msgs });
      }
    }

    await db.MessageStats.bulkCreate(msgRows);
    console.log(`  Inserted ${msgRows.length} message stat rows.`);

    console.log("\nDone!");

    process.exit(0);
  } catch (error) {
    console.error("Error:", error);
    process.exit(1);
  }
}

run();
