export type YearProgress = {
  year: number;
  /** 1-based day of the year; today counts as done. */
  dayOfYear: number;
  totalDays: 365 | 366;
  daysLeft: number;
  /** Whole percent, floored so 100% only shows on the last day. */
  percentComplete: number;
};

export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

/** Year progress for the given local date. */
export function getYearProgress(date: Date = new Date()): YearProgress {
  const year = date.getFullYear();
  const totalDays = isLeapYear(year) ? 366 : 365;
  // Use UTC midnights so daylight-saving shifts never skew the day count.
  const startOfYear = Date.UTC(year, 0, 1);
  const today = Date.UTC(year, date.getMonth(), date.getDate());
  const dayOfYear = Math.round((today - startOfYear) / 86_400_000) + 1;

  return {
    year,
    dayOfYear,
    totalDays,
    daysLeft: totalDays - dayOfYear,
    percentComplete: Math.floor((dayOfYear / totalDays) * 100),
  };
}
