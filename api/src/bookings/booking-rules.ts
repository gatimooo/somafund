// Pure booking rules: no database and no framework, so they are easy to unit-test.
// Dates are calendar dates at the venue ("YYYY-MM-DD"); times are "HH:mm".

export const OPEN_MINUTES = 8 * 60; // 08:00
export const CLOSE_MINUTES = 18 * 60; // 18:00
export const SLOT_STEP = 30;
export const MIN_DURATION = 30;
export const MAX_DURATION = 180;
export const MAX_DAYS_AHEAD = 30;
export const MAX_UPCOMING_BOOKINGS = 3;

const VENUE_OFFSET_MINUTES = 3 * 60; // Kenya is UTC+3 all year

const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function parseTime(value: string): number | null {
  const m = TIME_RE.exec(value);
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
}

export function isValidDate(value: string): boolean {
  if (!DATE_RE.test(value)) return false;
  const d = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

export const toDbDate = (value: string) => new Date(`${value}T00:00:00.000Z`);
export const fromDbDate = (d: Date) => d.toISOString().slice(0, 10);

// The current date and minute of the day at the venue.
export function venueNow(now: Date = new Date()) {
  const shifted = new Date(now.getTime() + VENUE_OFFSET_MINUTES * 60_000);
  return {
    date: shifted.toISOString().slice(0, 10),
    minutes: shifted.getUTCHours() * 60 + shifted.getUTCMinutes(),
  };
}

export function addDays(date: string, days: number): string {
  const d = toDbDate(date);
  d.setUTCDate(d.getUTCDate() + days);
  return fromDbDate(d);
}

export const isSunday = (date: string) => toDbDate(date).getUTCDay() === 0;

export function overlaps(aStart: number, aEnd: number, bStart: number, bEnd: number): boolean {
  return aStart < bEnd && bStart < aEnd; // touching slots (10:00 end, 10:00 start) do not overlap
}

// Returns a message for the first rule broken, or null when the slot is valid.
export function validateSlot(
  slot: { date: string; startTime: string; endTime: string },
  now: Date = new Date(),
): string | null {
  if (!isValidDate(slot.date)) return 'Choose a real date.';
  const start = parseTime(slot.startTime);
  const end = parseTime(slot.endTime);
  if (start === null || end === null) return 'Times must look like 09:30.';
  if (start % SLOT_STEP !== 0 || end % SLOT_STEP !== 0) return 'Times must be on the hour or half hour.';
  if (end <= start) return 'The end time must be after the start time.';
  if (end - start < MIN_DURATION) return `Book at least ${MIN_DURATION} minutes.`;
  if (end - start > MAX_DURATION) return `Book at most ${MAX_DURATION / 60} hours at a time.`;
  if (start < OPEN_MINUTES || end > CLOSE_MINUTES) return 'We are open from 08:00 to 18:00.';
  if (isSunday(slot.date)) return 'We are closed on Sundays.';

  const today = venueNow(now);
  if (slot.date < today.date || (slot.date === today.date && start <= today.minutes)) {
    return 'That time has already passed.';
  }
  if (slot.date > addDays(today.date, MAX_DAYS_AHEAD)) {
    return `You can book up to ${MAX_DAYS_AHEAD} days ahead.`;
  }
  return null;
}
