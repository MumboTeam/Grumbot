import express from "express";
import {
  getMembership,
  getXpSnapshots,
  getMessageStats,
  getBuildOfTheWeek,
  getOnARoll,
  getMostImproved,
} from "../controllers/stats.js";

const router = express.Router();

router.get("/membership", getMembership);
router.get("/xp", getXpSnapshots);
router.get("/messages", getMessageStats);
router.get("/build-of-the-week", getBuildOfTheWeek);
router.get("/on-a-roll", getOnARoll);
router.get("/most-improved", getMostImproved);

export default router;
