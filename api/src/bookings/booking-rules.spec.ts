import { addDays, isSunday, isValidDate, overlaps, parseTime, validateSlot, venueNow } from './booking-rules';

// A fixed "now": Monday 7 Dec 2026, 10:00 in Nairobi (07:00 UTC).
const NOW = new Date('2026-12-07T07:00:00.000Z');
const slot = (over: Partial<{ date: string; startTime: string; endTime: string }> = {}) => ({
  date: '2026-12-09', // Wednesday
  startTime: '09:00',
  endTime: '10:00',
  ...over,
});

describe('booking rules', () => {
  it('parses times and dates strictly', () => {
    expect(parseTime('09:30')).toBe(570);
    expect(parseTime('24:00')).toBeNull();
    expect(parseTime('9:30')).toBeNull();
    expect(isValidDate('2026-02-30')).toBe(false);
    expect(isValidDate('2026-12-09')).toBe(true);
  });

  it('treats touching slots as not overlapping', () => {
    expect(overlaps(540, 600, 600, 660)).toBe(false);
    expect(overlaps(540, 600, 570, 630)).toBe(true);
    expect(overlaps(540, 720, 600, 630)).toBe(true);
  });

  it('uses Nairobi time for today', () => {
    expect(venueNow(new Date('2026-12-07T22:30:00.000Z'))).toEqual({ date: '2026-12-08', minutes: 90 });
    expect(addDays('2026-12-30', 3)).toBe('2027-01-02');
    expect(isSunday('2026-12-06')).toBe(true);
  });

  it('accepts a good slot', () => {
    expect(validateSlot(slot(), NOW)).toBeNull();
  });

  it.each([
    [{ startTime: '07:30', endTime: '08:30' }, 'open'],
    [{ startTime: '17:00', endTime: '18:30' }, 'open'],
    [{ startTime: '09:15', endTime: '10:00' }, 'half hour'],
    [{ startTime: '10:00', endTime: '09:00' }, 'after the start'],
    [{ startTime: '09:00', endTime: '13:00' }, 'at most'],
    [{ date: '2026-12-13' }, 'Sundays'],
    [{ date: '2026-12-02' }, 'passed'],
    [{ date: '2026-12-07', startTime: '09:00', endTime: '10:00' }, 'passed'],
    [{ date: '2027-02-01' }, 'days ahead'],
    [{ date: '2026-13-01' }, 'real date'],
  ])('rejects %j', (over, fragment) => {
    expect(validateSlot(slot(over), NOW)).toContain(fragment);
  });

  it('allows a later slot today', () => {
    expect(validateSlot(slot({ date: '2026-12-07', startTime: '14:00', endTime: '15:00' }), NOW)).toBeNull();
  });
});
