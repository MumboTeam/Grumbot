import { Request, Response } from "express";
import { Client } from "discord.js";
import { executeModerationAction } from "../../../services/commands/moderationService.js";
import { logger } from "../../../utils/logger.js";

export const createInfraction = (client: Client) => {
  return async (req: Request, res: Response) => {
    try {
      const {
        playerId,
        playerName,
        moderatorId,
        action,
        length,
        reason,
        context,
        type, // Support for legacy "type" param, equivalent to "context"
      } = req.body;

      if (!playerId || !playerName || !moderatorId || !action || !reason) {
        return res.status(400).json({ error: "All fields are required" });
      }

      const validatedContext = (context || type || "spooncraft") as
        | "spooncraft"
        | "events";

      if (!["spooncraft", "events"].includes(validatedContext)) {
        return res.status(400).json({
          error: "Invalid context. Must be 'spooncraft' or 'events'.",
        });
      }

      console.log(
        `Context: ${context}, Validated Context: ${validatedContext}`,
      );

      const result = await executeModerationAction({
        client: client,
        action: action.toLowerCase(),
        context: validatedContext,
        reason: reason,
        duration: length,

        targetId: playerId,
        targetSource: "minecraft",
        minecraftTargetName: playerName,

        moderatorId: moderatorId,
        moderatorSource: "minecraft",
      });

      if (!result.success) {
        return res.status(400).json({ error: result.error });
      }

      res.status(201).json({ success: true, message: result.replyMessage });
    } catch (error) {
      logger.error("Error in infractions endpoint:", error);
      res.status(500).json({ error: "Internal Server Error" });
    }
  };
};
