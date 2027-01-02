/**
 * The published timetable covers a fixed range of dates, and past its last day
 * the engine correctly reports no trains at all. That emptied the map on
 * 1 January 2027, the day after the Namtang feed's calendars ran out. Until the
 * cache is refreshed, show the same weekday from the last weeks it does cover.
 */

/** How far back to look for a covered week: about ten years. */
const MAX_WEEKS_BACK = 520;
/** Same-weekday dates compared, so a public holiday's thinner timetable isn't
 *  the one that gets repeated. */
const WEEKS_COMPARED = 4;

/** `yyyymmdd` moved by whole days, in plain calendar arithmetic. */
function addDays(yyyymmdd: number, days: number): number {
  const d = new Date(
    Date.UTC(Math.floor(yyyymmdd / 10_000), (Math.floor(yyyymmdd / 100) % 100) - 1, yyyymmdd % 100),
  );
  d.setUTCDate(d.getUTCDate() + days);
  return d.getUTCFullYear() * 10_000 + (d.getUTCMonth() + 1) * 100 + d.getUTCDate();
}

/**
 * The date whose timetable to run for `yyyymmdd`. That is the date itself
 * whenever the cache has trains for it. `middayTrains` reports how many trains
 * run at noon on a date; Bangkok's network is never empty then, so zero means
 * the cache doesn't cover that day.
 */
export function resolveServiceDate(
  yyyymmdd: number,
  middayTrains: (yyyymmdd: number) => number,
): number {
  if (middayTrains(yyyymmdd) > 0) return yyyymmdd;

  for (let week = 1; week <= MAX_WEEKS_BACK; week++) {
    const latest = addDays(yyyymmdd, -7 * week);
    let best = latest;
    let bestCount = middayTrains(latest);
    if (bestCount === 0) continue;
    for (let i = 1; i < WEEKS_COMPARED; i++) {
      const earlier = addDays(latest, -7 * i);
      const count = middayTrains(earlier);
      if (count > bestCount) {
        best = earlier;
        bestCount = count;
      }
    }
    return best;
  }
  return yyyymmdd;
}
