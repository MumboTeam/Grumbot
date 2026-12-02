import type { MemberInfo } from "../../../../backend/src/api/routes/members";
import type { CaseInstance } from "../../../../backend/src/models/case";

type RoleColors = NonNullable<MemberInfo["roles"]>[number]["colors"];

export function fromMillis(millis: number): string {
  if (millis <= 0) {
    return "0 seconds";
  }

  const days = Math.floor(millis / (1000 * 60 * 60 * 24));
  const hours = Math.floor((millis % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  const minutes = Math.floor((millis % (1000 * 60 * 60)) / (1000 * 60));
  const seconds = Math.floor((millis % (1000 * 60)) / 1000);

  const parts: string[] = [];

  if (days > 0) parts.push(`${days} ${days === 1 ? "day" : "days"}`);
  if (hours > 0) parts.push(`${hours} ${hours === 1 ? "hour" : "hours"}`);
  if (minutes > 0)
    parts.push(`${minutes} ${minutes === 1 ? "minute" : "minutes"}`);
  if (seconds > 0 || parts.length === 0) {
    parts.push(`${seconds} ${seconds === 1 ? "second" : "seconds"}`);
  }

  return parts.join(" ");
}

export function roleStyle(colors: RoleColors) {
  if (colors.primaryColor === 0) return { backgroundColor: "#c4c9ce" }; // no color

  if (!colors.secondaryColor) {
    // regular role
    return {
      backgroundColor: `#${colors.primaryColor.toString(16).padStart(6, "0")}`,
    };
  } else if (!colors.tertiaryColor) {
    // gradient role
    return {
      background: `linear-gradient(to right, #${colors.primaryColor.toString(16).padStart(6, "0")}, #${colors.secondaryColor.toString(16).padStart(6, "0")})`,
    };
  } else {
    // holographic role
    return {
      background: `linear-gradient(to right, #${colors.primaryColor.toString(16).padStart(6, "0")}, #${colors.secondaryColor.toString(16).padStart(6, "0")}, #${colors.tertiaryColor.toString(16).padStart(6, "0")})`,
    };
  }
}

export function infractionColor(infraction: CaseInstance) {
  const action = infraction.action;

  if (action === "verbal") return "#F2FF00";
  if (action === "warn") return "#FFD000";
  if (action === "kick") return "#FF8400";
  if (action === "mute") return "#FF4800";
  if (action === "ban") return "#FF0000";
  if (action === "unban") return "#0DFF00";
  if (action === "unmute") return "#9DFF00";
}

export function decimalColorToHue(colorInt: number) {
  const r = (colorInt >> 16) & 255;
  const g = (colorInt >> 8) & 255;
  const b = colorInt & 255;

  const rNorm = r / 255,
    gNorm = g / 255,
    bNorm = b / 255;
  const max = Math.max(rNorm, gNorm, bNorm);
  const min = Math.min(rNorm, gNorm, bNorm);

  let h = 0;
  if (max !== min) {
    const d = max - min;
    if (max === rNorm) h = (gNorm - bNorm) / d + (gNorm < bNorm ? 6 : 0);
    else if (max === gNorm) h = (bNorm - rNorm) / d + 2;
    else h = (rNorm - gNorm) / d + 4;
    h /= 6;
  }

  const absoluteHue = h * 360;

  // The base background images have a hue of ~110
  return absoluteHue - 110;
}
