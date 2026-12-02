import { Collection } from "discord.js";
import { Command } from "./command.js";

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
    roundRect(
      x: number,
      y: number,
      w: number,
      h: number,
      radii: number | number[],
    ): void;
    textDrawingMode: "path" | "glyph";
  }

  interface MinecraftTextComponent {
    text: string;
    color?: string;
    bold?: boolean;
    italic?: boolean;
    underlined?: boolean;
    strikethrough?: boolean;
    obfuscated?: boolean;
    extra?: MinecraftTextComponent[];
    insertion?: string;
  }
}
