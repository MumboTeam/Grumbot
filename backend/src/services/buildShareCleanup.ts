import fs from "fs/promises";
import path from "path";
import { logger } from "../utils/logger.js";
import { ROOT_DIR } from "../utils/paths.js";

const KEEP_WINDOW = 7 * 24 * 60 * 60 * 1000; // 1 week

export async function cleanupBuildShareImages() {
  try {
    const buildsDir = path.join(ROOT_DIR, "uploads", "builds");

    try {
      await fs.access(buildsDir);
    } catch {
      return; // Directory doesn't exist, nothing to clean up
    }

    const files = await fs.readdir(buildsDir);
    const now = Date.now();
    let deletedCount = 0;

    for (const file of files) {
      const filePath = path.join(buildsDir, file);
      try {
        const stats = await fs.stat(filePath);
        if (now - stats.mtimeMs > KEEP_WINDOW) {
          await fs.unlink(filePath);
          deletedCount++;
        }
      } catch (err) {
        logger.error(
          `[buildShareCleanup] Failed to process file ${filePath}: `,
          err,
        );
      }
    }

    if (deletedCount > 0) {
      logger.info(
        `[buildShareCleanup] Cleaned up ${deletedCount} old build share images`,
      );
    }
  } catch (error) {
    logger.error("[buildShareCleanup] Failed to run cleanup:", error);
  }
}
