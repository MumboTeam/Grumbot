import path from "node:path";
import winston from "winston";
import "winston-daily-rotate-file";
import { ROOT_DIR } from "./paths.js";

const { combine, timestamp, printf, colorize, errors, json } = winston.format;

// Format for the console
const consoleFormat = combine(
  colorize(),
  timestamp({ format: "YYYY-MM-DD HH:mm:ss" }),
  errors({ stack: true }), // Print stack traces
  printf(({ level, message, timestamp, stack, ...metadata }) => {
    let msg = `${timestamp} [${level}]: ${message}`;
    if (Object.keys(metadata).length > 0) {
      msg += ` ${JSON.stringify(metadata)}`;
    }
    if (stack) {
      msg += `\n${stack}`;
    }
    return msg;
  }),
);

// Format for log files
const fileFormat = combine(
  timestamp({ format: "YYYY-MM-DD HH:mm:ss" }),
  errors({ stack: true }),
  json(),
);

// Create the logger instance
export const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || "info", // Default log minimum level
  transports: [
    // Console Output
    new winston.transports.Console({
      format: consoleFormat,
    }),

    // Dedicated Error File (Only saves errors, rotated daily)
    new winston.transports.DailyRotateFile({
      filename: path.join(ROOT_DIR, "logs", "error-%DATE%.log"),
      datePattern: "YYYY-MM-DD",
      maxSize: "20m",
      maxFiles: "14d",
      level: "error", // Only errors go here
      format: fileFormat,
    }),

    // Dedicated Combined File (Saves all logs (info, warn, error), rotated daily)
    new winston.transports.DailyRotateFile({
      filename: path.join(ROOT_DIR, "logs", "combined-%DATE%.log"),
      datePattern: "YYYY-MM-DD",
      maxSize: "20m",
      maxFiles: "14d",
      format: fileFormat,
    }),
  ],
});
