function toMillis(duration) {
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

function fromMillis(millis) {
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

function getTimeSince(fromDate) {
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

module.exports = { toMillis, fromMillis, getTimeSince };
