import { Op } from "sequelize";
import db from "../models/index.js";
import { scheduleRecurringJob } from "./scheduler.js";

const { Session, McCode } = db;

export function scheduleCleanup() {
  scheduleRecurringJob("daily-cleanup", 24 * 60 * 60 * 1000, runCleanup);
}

async function runCleanup() {
  try {
    console.log("Running daily cleanup...");

    // Clean Sessions
    const deletedSessions = await Session.destroy({
      where: {
        updatedAt: {
          [Op.lt]: Date.now() - 30 * 24 * 60 * 60 * 1000, // 30 days
        },
      },
    });

    // Clean McCodes
    const deletedMcCodes = await McCode.destroy({
      where: {
        createdAt: {
          [Op.lt]: Date.now() - 24 * 60 * 60 * 1000, // 1 day
        },
      },
    });

    console.log(
      `Daily cleanup complete. Removed ${deletedSessions} dormant sessions and ${deletedMcCodes} old McCodes.`,
    );
  } catch (error) {
    console.error("Error running daily cleanup:", error);
  }
}
