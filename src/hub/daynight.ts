/**
 * Day and night follow the real clock in UK time. Sunrise and sunset are
 * approximate London times for the middle of each month (local clock time).
 */
const SUNRISE = [8.1, 7.4, 6.4, 6.3, 5.3, 4.8, 5.0, 5.7, 6.6, 7.3, 7.1, 7.9];
const SUNSET = [16.3, 17.2, 18.0, 19.9, 20.7, 21.3, 21.2, 20.4, 19.3, 18.2, 16.4, 15.9];

/** Hours (0–24, fractional) and month (0–11) in Europe/London. */
export function londonClock(now = new Date()): { hour: number; month: number } {
  try {
    const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', hour: 'numeric', minute: 'numeric', month: 'numeric', hourCycle: 'h23' }).formatToParts(now);
    const get = (t: string) => Number(parts.find((p) => p.type === t)?.value ?? 0);
    return { hour: get('hour') + get('minute') / 60, month: get('month') - 1 };
  } catch {
    return { hour: now.getHours() + now.getMinutes() / 60, month: now.getMonth() };
  }
}

/** 1 = full day, 0 = full night, with a soft 1.5-hour dusk and dawn. */
export function daylight(now = new Date(), override?: number): number {
  const { hour, month } = londonClock(now);
  const h = override ?? hour;
  const rise = SUNRISE[month], set = SUNSET[month];
  const ramp = 0.75;
  const up = Math.min(1, Math.max(0, (h - (rise - ramp)) / (2 * ramp)));
  const down = Math.min(1, Math.max(0, ((set + ramp) - h) / (2 * ramp)));
  return Math.min(up, down);
}
