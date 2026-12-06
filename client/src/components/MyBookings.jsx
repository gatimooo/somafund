import CancelBooking from '@/components/CancelBooking.jsx';
import { ErrorState, Loading } from '@/components/Status.jsx';
import { formatDayShort, slotLabel, todayISO } from '@/booking-utils.js';

export default function MyBookings({ state, onChanged }) {
  const today = todayISO();
  if (state.status === 'loading') return <Loading label="Loading your bookings" />;
  if (state.status === 'error') return <ErrorState message={state.error} onRetry={onChanged} />;
  if (state.rows.length === 0) {
    return <p className="max-w-[52ch] text-muted-foreground">You have no bookings yet. Pick a day above and book a slot.</p>;
  }
  return (
    <ul>
      {state.rows.slice(0, 15).map((b) => {
        const upcoming = b.status === 'CONFIRMED' && b.date >= today;
        const label = b.status === 'CANCELLED' ? 'Cancelled' : upcoming ? 'Confirmed' : 'Done';
        return (
          <li key={b.id} className="flex flex-wrap items-center justify-between gap-3 border-t py-4 last:border-b">
            <div>
              <p className="font-bold">{b.resource.name}</p>
              <p className="text-muted-foreground">{formatDayShort(b.date)} · {slotLabel(b)} · {label}</p>
            </div>
            {upcoming && <CancelBooking booking={b} endpoint={`/bookings/${b.id}/cancel`} onDone={onChanged} />}
          </li>
        );
      })}
    </ul>
  );
}
