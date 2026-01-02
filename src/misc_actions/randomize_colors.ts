import db from "../models/index.js";

const { Member, sequelize } = db;

const COLORS = [
  "#1ABC9C", // MumboJumbo
  "#DB0000", // Discord Admin
  "#FF4F00", // Discord Moderator
  "#5077F5", // SC Admin
  "#00AC7F", // SC Mod
  "#A10294", // Event Manager
  "#AD1457", // Event Staff

  "#EA625E", // Mumbo Spoon
  "#FFEE77", // Spoon Spoon
  "#200344", // End Spoon
  "#E67B53", // Nether Spoon
  "#D3A6E2", // Shulk Spoon
  "#193EAD", // Lapis Spoon
  "#03616B", // Prismarine Spoon
  "#EEB954", // Honey Spoon
  "#3D8337", // Bamboo Spoon
  "#976228", // Benji Spoon
  "#FFCC99", // Kubo Spoon
  "#94FFBD", // Slime Spoon
  "#B74AFF", // Amethyst Spoon
  "#766B65", // Netherite Spoon
  "#6F4B9C", // Obsidian Spoon
  "#FF168B", // Redstone Spoon
  "#6591DE", // Bluestone Spoon
  "#00B1FF", // Legacy Spoon
  "#0CE034", // Emerald Spoon
  "#8DECFF", // Diamond Spoon
  "#BB9202", // Gold Spoon
  "#9EC0C0", // Iron Spoon
  "#BDAA91", // Table Spoon
  "#E2842B", // Copper Spoon
  "#796D8B", // Tea Spoon
  "#8D976E", // Plastic Spoon
  "#AA9C52", // Rusty Spoon

  "#2ECC71", // Special Spoon
  "#11806A", // Noob Spoon
  "#4CB679", // Bots
];

async function randomizeColors() {
  try {
    await sequelize.authenticate();
    console.log("Database connected.");

    const members = await Member.findAll();
    console.log(`Randomizing colors for ${members.length} members...`);

    let updatedCount = 0;

    for (const member of members) {
      // Pick a random color from the list
      const randomHex = COLORS[Math.floor(Math.random() * COLORS.length)];
      const colorInt = parseInt(randomHex.replace("#", ""), 16);

      await member.update({ color: colorInt });
      updatedCount++;
    }

    console.log(`Successfully randomized colors for ${updatedCount} members.`);
  } catch (error) {
    console.error("Error randomizing colors:", error);
  } finally {
    await sequelize.close();
  }
}

randomizeColors();
