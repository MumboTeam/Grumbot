import path from "path";
import fs from "fs";
import { ROOT_DIR } from "../utils/paths.js";

export type MinecraftStatCategory =
  | "minecraft:custom"
  | "minecraft:used"
  | "minecraft:mined"
  | "minecraft:crafted"
  | "minecraft:killed"
  | "minecraft:picked_up"
  | "minecraft:broken"
  | "minecraft:dropped"
  | "minecraft:killed_by";

type MinecraftStats = {
  [C in MinecraftStatCategory]: Record<string, number>;
};

export type AggregatedStats = {
  [C in MinecraftStatCategory]: {
    key: string;
    values: {
      player: string;
      value: number;
    }[];
  }[];
};

const worldPath = process.argv[2];

if (worldPath === undefined) {
  console.log("Path to world folder is required");
  process.exit(1);
}

const statsFolder = path.join(worldPath, "stats");

const statistics: AggregatedStats = {
  "minecraft:custom": [],
  "minecraft:used": [],
  "minecraft:mined": [],
  "minecraft:crafted": [],
  "minecraft:killed": [],
  "minecraft:picked_up": [],
  "minecraft:broken": [],
  "minecraft:dropped": [],
  "minecraft:killed_by": [],
};

const players = fs.readdirSync(statsFolder);

for (const player of players) {
  const playerFile = fs.readFileSync(path.join(statsFolder, player));
  const playerData: MinecraftStats = JSON.parse(playerFile.toString("utf8"))[
    "stats"
  ];

  for (const [category, values] of Object.entries(playerData)) {
    const cat = category as MinecraftStatCategory;

    for (const [statKey, value] of Object.entries(values)) {
      // Find existing entry for this statKey
      let entry = statistics[cat].find((e) => e.key === statKey);

      // If it doesn't exist, create it
      if (!entry) {
        entry = { key: statKey, values: [] };
        statistics[cat].push(entry);
      }

      // Add this player's value
      entry.values.push({
        player: player.substring(0, player.length - 5),
        value,
      });
    }
  }
}

fs.writeFileSync(
  path.join(ROOT_DIR, "web/public/mcstats", path.basename(worldPath) + ".json"),
  JSON.stringify(statistics),
);
