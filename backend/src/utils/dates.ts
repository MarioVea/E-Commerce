/** Returns the next calendar day for an ISO date (`YYYY-MM-DD`). */
export function nextDate(date: string): string {
  const [year, month, day] = date.split('-').map(Number)
  const next = new Date(Date.UTC(year, month - 1, day + 1))
  return next.toISOString().slice(0, 10)
}

/** Inclusive lower bound in UTC for a `YYYY-MM-DD` filter. */
export function startOfDayUtc(date: string): string {
  return `${date}T00:00:00.000Z`
}

/** Exclusive upper bound in UTC for a `YYYY-MM-DD` filter. */
export function endOfDayUtcExclusive(date: string): string {
  return `${nextDate(date)}T00:00:00.000Z`
}
