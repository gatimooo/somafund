import { CLOSE, OPEN, slotLabel, toMin } from '@/booking-utils.js';

const KIND = { DEVICE: 'Device', LAB: 'Lab' };
const pct = (m) => ((m - OPEN) / (CLOSE - OPEN)) * 100;

// One ruled row per device or lab. The bar is a picture of the day; the words
// underneath say the same thing, so nothing depends on colour alone.
export default function DayTimeline({ resources, bookings }) {
  return (
    <ul>
      {resources.map((r) => {
        const rows = bookings.filter((b) => b.resourceId === r.id);
        return (
          <li key={r.id} className="grid gap-2 border-t py-4 last:border-b">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3">
              <h3 className="font-bold">{r.name}</h3>
              <span className="text-sm text-muted-foreground">{KIND[r.kind]}{r.description ? ` · ${r.description}` : ''}</span>
            </div>
            <div aria-hidden="true" className="relative h-3 rounded-sm bg-muted">
              {rows.map((b) => (
                <span
                  key={b.id}
                  className={`absolute inset-y-0 rounded-sm ${b.mine ? 'bg-primary' : 'bg-foreground/60'}`}
                  style={{ left: `${pct(toMin(b.startTime))}%`, width: `${pct(toMin(b.endTime)) - pct(toMin(b.startTime))}%` }}
                />
              ))}
            </div>
            <p className="text-sm">
              {rows.length === 0
                ? 'Free all day (08:00 to 18:00)'
                : `Booked: ${rows.map((b) => (b.mine ? `${slotLabel(b)} (yours)` : slotLabel(b))).join(', ')}`}
            </p>
          </li>
        );
      })}
    </ul>
  );
}
