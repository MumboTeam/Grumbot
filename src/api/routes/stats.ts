import express from "express";
import {
  getMembership,
  getXpSnapshots,
  getMessageStats,
} from "../controllers/stats.js";

const router = express.Router();

router.get("/membership", getMembership);
router.get("/xp", getXpSnapshots);
router.get("/messages", getMessageStats);

export default router;
