/**
 * Converts a duration string (e.g., "10s", "5m", "2h", "3d") into milliseconds.
 * Supported units: 's' (seconds), 'm' (minutes), 'h' (hours), 'd' (days).
 *
 * @param duration - The string representing duration with a unit suffix.
 * @returns The duration in milliseconds, or null if the format is invalid.
 */
export function toMillis(duration: string): number | null {
  const match = /^(\d+)([smhd])$/.exec(duration);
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
    default:
      return null;
  }
}

/**
 * Converts a duration in milliseconds into a human-readable string representation
 * of the largest whole unit (e.g., "5 minutes", "1 hour").
 *
 * @param millis - The duration in milliseconds.
 * @returns A formatted string like "5 days" or "1 second", or undefined if the value doesn't cleanly divide into supported units.
 */
export function fromMillis(millis: number): string | undefined {
  const units = [
    { ms: 86400000, singular: "day", plural: "days" },
    { ms: 3600000, singular: "hour", plural: "hours" },
    { ms: 60000, singular: "minute", plural: "minutes" },
    { ms: 1000, singular: "second", plural: "seconds" },
  ];

  for (const { ms, singular, plural } of units) {
    if (millis % ms === 0) {
      const value = millis / ms;
      const suffix = value === 1 ? singular : plural;
      return `${value} ${suffix}`;
    }
  }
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
