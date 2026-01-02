import db from "../models/index.js";

async function run() {
  try {
    console.log("Connecting to database...");
    await db.sequelize.authenticate();
    console.log("Database connected.");

    const members = await db.Member.findAll({
      where: { xp: 0 },
    });

    console.log(`Found ${members.length} members with 0 xp.`);

    let count = 0;
    for (const member of members) {
      const randomXp = Math.floor(Math.random() * 1101);
      member.xp = randomXp;
      await member.save();
      count++;
      if (count % 100 === 0) console.log(`Updated ${count} members...`);
    }

    console.log(`Finished! Updated ${count} members.`);
    process.exit(0);
  } catch (error) {
    console.error("Error:", error);
    process.exit(1);
  }
}

run();
