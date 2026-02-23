interface StatFormatter {
  (value: number): string;
}

const DECIMAL_FORMAT = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const DEFAULT: StatFormatter = (value) =>
  new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(value);

const DIVIDE_BY_TEN: StatFormatter = (value) =>
  DECIMAL_FORMAT.format(value * 0.1);

const DISTANCE: StatFormatter = (cm) => {
  const meters = cm / 100.0;
  const kilometers = meters / 1000.0;

  if (kilometers > 0.5) {
    return `${DECIMAL_FORMAT.format(kilometers)} km`;
  } else if (meters > 0.5) {
    return `${DECIMAL_FORMAT.format(meters)} m`;
  } else {
    return `${cm} cm`;
  }
};

const TIME: StatFormatter = (value) => {
  const seconds = value / 20.0;
  const minutes = seconds / 60.0;
  const hours = minutes / 60.0;
  const days = hours / 24.0;
  const years = days / 365.0;

  if (years > 0.5) {
    return `${DECIMAL_FORMAT.format(years)} y`;
  } else if (days > 0.5) {
    return `${DECIMAL_FORMAT.format(days)} d`;
  } else if (hours > 0.5) {
    return `${DECIMAL_FORMAT.format(hours)} h`;
  } else if (minutes > 0.5) {
    return `${DECIMAL_FORMAT.format(minutes)} min`;
  } else {
    return `${seconds} s`;
  }
};

export function getFormatterForStat(statKey: string): StatFormatter {
  if (statKey.endsWith("_one_cm") || statKey.endsWith("_cm")) {
    return DISTANCE;
  }

  if (statKey.includes("time") || statKey.includes("one_minute")) {
    return TIME;
  }

  if (statKey.includes("damage_")) {
    return DIVIDE_BY_TEN;
  }

  return DEFAULT;
}

export const StatFormatter = {
  DEFAULT,
  DIVIDE_BY_TEN,
  DISTANCE,
  TIME,
};
