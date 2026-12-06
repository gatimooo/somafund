// Helpers for the bookings screens. Dates are "YYYY-MM-DD", times are "HH:mm".
// The venue is in Nairobi (UTC+3, no daylight saving), matching the server.
export const OPEN = 8 * 60;
export const CLOSE = 18 * 60;
export const STEP = 30;
export const MAX_LEN = 180;
export const MAX_AHEAD = 30;

const nairobi = () => new Date(Date.now() + 3 * 3_600_000);
export const todayISO = () => nairobi().toISOString().slice(0, 10);
export const nowMinutes = () => nairobi().getUTCHours() * 60 + nairobi().getUTCMinutes();

const utc = (iso) => new Date(`${iso}T00:00:00Z`);
export function addDays(iso, n) {
  const d = utc(iso);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
export const isSunday = (iso) => utc(iso).getUTCDay() === 0;
export const weekDays = (start) => Array.from({ length: 7 }, (_, i) => addDays(start, i));
export const firstOpenDay = (start) => weekDays(start).find((d) => !isSunday(d));

const fmt = (opts) => new Intl.DateTimeFormat('en-KE', { timeZone: 'UTC', ...opts });
const weekday = fmt({ weekday: 'short' });
const dayMonth = fmt({ day: 'numeric', month: 'short' });
const long = fmt({ weekday: 'long', day: 'numeric', month: 'long' });
export const formatWeekday = (iso) => weekday.format(utc(iso));
export const formatDayMonth = (iso) => dayMonth.format(utc(iso));
export const formatDayLong = (iso) => long.format(utc(iso));
export const formatDayShort = (iso) => `${formatWeekday(iso)} ${formatDayMonth(iso)}`;

export const toMin = (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
export const toTime = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

// Start times still open on this day (nothing in the past).
export function startTimes(day) {
  const after = day === todayISO() ? nowMinutes() : -1;
  const out = [];
  for (let m = OPEN; m < CLOSE; m += STEP) if (m > after) out.push(toTime(m));
  return out;
}

// End times: 30 minutes to 3 hours after the start, never past closing.
export function endTimes(start) {
  if (!start) return [];
  const s = toMin(start);
  const out = [];
  for (let m = s + STEP; m <= Math.min(s + MAX_LEN, CLOSE); m += STEP) out.push(toTime(m));
  return out;
}

export const slotLabel = (b) => `${b.startTime}–${b.endTime}`;

export function clashes(bookings, resourceId, start, end) {
  const s = toMin(start);
  const e = toMin(end);
  return bookings.some((b) => b.resourceId === resourceId && s < toMin(b.endTime) && toMin(b.startTime) < e);
}
