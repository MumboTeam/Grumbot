/**
 * Converts a duration string (e.g., "10s", "5m", "2h", "3d") into milliseconds.
 * Supported units: 's' (seconds), 'm' (minutes), 'h' (hours), 'd' (days).
 *
 * @param duration - The string representing duration with a unit suffix.
 * @returns The duration in milliseconds, or null if the format is invalid.
 */
export function toMillis(duration: string): number | null {
  const match = /^(\d+)([smhdw])$/.exec(duration);
  if (!match) return null;

  const value = parseInt(match[1], 10);
  const unit = match[2];

  switch (unit) {
    case "s":
      return value * 1000;
    case "m":
      return value * 60 * 1000;
    case "h":
      return value * 60 * 60 * 1000;
    case "d":
      return value * 24 * 60 * 60 * 1000;
    case "w":
      return value * 7 * 24 * 60 * 60 * 1000;
    default:
      return null;
  }
}

/**
 * Converts a duration in milliseconds into a human-readable string representation
 * (e.g., "5 minutes", "1 hour 30 minutes").
 *
 * @param millis - The duration in milliseconds.
 * @returns A formatted string like "1 day 2 hours" or "0 seconds".
 */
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

/**
 * Calculates the time elapsed since a given date in terms of years, months, and days.
 * Returns zeros if the provided date is invalid or in the future.
 *
 * @param fromDate - The start date to calculate the elapsed time from.
 * @returns An object containing the elapsed years, months, and days.
 */
export function getTimeSince(fromDate: Date) {
  if (!(fromDate instanceof Date) || isNaN(fromDate.getTime())) {
    return { years: 0, months: 0, days: 0 };
  }

  const today = new Date();

  if (fromDate.getTime() > today.getTime()) {
    return { years: 0, months: 0, days: 0 };
  }

  let years = today.getFullYear() - fromDate.getFullYear();
  let months = today.getMonth() - fromDate.getMonth();
  let days = today.getDate() - fromDate.getDate();

  if (days < 0) {
    // Borrow days from previous month
    const prevMonthDate = new Date(today.getFullYear(), today.getMonth(), 0);
    const daysInPrevMonth = prevMonthDate.getDate();
    days += daysInPrevMonth;
    months -= 1;
  }

  if (months < 0) {
    months += 12;
    years -= 1;
  }

  return { years, months, days };
}
