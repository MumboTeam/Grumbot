import { Op } from "sequelize";
import db from "../models/index.js";

const { Session, McCode } = db;

const ONE_DAY_MS = 24 * 60 * 60 * 1000;

export async function scheduleCleanup() {
  await runCleanup();

  console.log("Scheduling next cleanup in 24 hours...");
  setTimeout(scheduleCleanup, ONE_DAY_MS);
}

async function runCleanup() {
  try {
    console.log("Running daily cleanup...");
    const thirtyDaysAgo = new Date(Date.now() - 30 * ONE_DAY_MS);
    const oneDayAgo = new Date(Date.now() - ONE_DAY_MS);

    // 1. Clean Sessions
    const deletedSessions = await Session.destroy({
      where: {
        updatedAt: {
          [Op.lt]: thirtyDaysAgo,
        },
      },
    });

    // 2. Clean McCodes
    const deletedMcCodes = await McCode.destroy({
      where: {
        createdAt: {
          [Op.lt]: oneDayAgo,
        },
      },
    });

    console.log(
      `Daily cleanup complete. Removed ${deletedSessions} dormant sessions and ${deletedMcCodes} old McCodes.`
    );
  } catch (error) {
    console.error("Error running daily cleanup:", error);
  }
}
