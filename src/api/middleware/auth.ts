import { Request, Response, NextFunction } from "express";
import db from "../../models/index.js";

const { ApiKey } = db;

export const authMiddleware = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const authHeader = req.headers.authorization;

  if (!authHeader) {
    return res.status(401).json({ error: "Unauthorized: Missing API Key" });
  }

  try {
    const validKey = await ApiKey.findOne({
      where: { key: authHeader },
    });

    if (!validKey) {
      return res.status(401).json({ error: "Unauthorized: Invalid API Key" });
    }

    next();
  } catch (error) {
    console.error("Auth Error:", error);
    return res.status(500).json({ error: "Internal Server Error" });
  }
};
