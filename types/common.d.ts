import { Collection } from "discord.js";
import { Request } from "express";
import { Command } from "./command";

declare module "discord.js" {
  export interface Client {
    commands: Collection<string, Command>;
  }
}

declare module "express-serve-static-core" {
  interface Request {
    rawBody?: string;
  }
}

declare global {
  interface CanvasRenderingContext2D {
    roundRect(x: number, y: number, w: number, h: number, radii: number | number[]): void;
    textDrawingMode: "path" | "glyph";
  }
}
