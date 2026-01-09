import express from "express";
import { Client } from "discord.js";
import { authMiddleware } from "../middleware/auth.js";
import { createInfraction } from "../controllers/mc/infractions.js";
import { checkWhitelist } from "../controllers/mc/whitelist.js";

const router = express.Router();

export default (client: Client) => {
  router.use(authMiddleware);

  router.post("/infractions", createInfraction(client));
  router.post("/whitelist", checkWhitelist);

  return router;
};
