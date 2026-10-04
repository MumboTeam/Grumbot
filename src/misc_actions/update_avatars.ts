import { Client, GatewayIntentBits, Events } from "discord.js";
import db from "../models/index.js";
import config from "../config.js";

async function run() {
  console.log("Starting avatar update script...");

  const client = new Client({
    intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMembers],
  });

  client.once(Events.ClientReady, async () => {
    console.log(`Logged in as ${client.user!.tag}!`);

    try {
      console.log("Connecting to database...");
      await db.sequelize.authenticate();
      console.log("Database connected.");

      const members = await db.Member.findAll();
      console.log(`Found ${members.length} members in the database.`);

      let updatedCount = 0;
      let failedCount = 0;

      for (const member of members) {
        try {
          const index = updatedCount + failedCount + 1;
          process.stdout.write(
            `[${index}/${members.length}] Updating ${
              member.username || member.id
            }... `,
          );

          // Fetch the user from Discord API
          const user = await client.users.fetch(member.id);

          // Get the avatar URL
          const avatarURL = user.displayAvatarURL({
            extension: "png",
            size: 256,
          });

          // Update database fields
          member.avatar = avatarURL;
          member.username = user.username;

          // Discord's global display name (if any), otherwise fallback to username
          member.displayname = user.globalName || user.username;

          await member.save();
          updatedCount++;
          process.stdout.write(`Done.\n`);

          // Micro-delay to be nice to the API and event loop
          await new Promise((resolve) => setTimeout(resolve, 50));
        } catch (error) {
          const message =
            error instanceof Error ? error.message : String(error);
          process.stdout.write(`Failed: ${message}\n`);
          failedCount++;
        }
      }

      console.log("\nUpdate completed!");
      console.log(`- Successfully updated: ${updatedCount}`);
      console.log(`- Failed/Skipped: ${failedCount}`);
      console.log(`- Total processed: ${updatedCount + failedCount}`);

      process.exit(0);
    } catch (error) {
      console.error("A critical error occurred during execution:", error);
      process.exit(1);
    }
  });

  try {
    await client.login(config.secrets.token);
  } catch (error) {
    console.error("Failed to login to Discord. Check your token.", error);
    process.exit(1);
  }
}

run();
