import { useEffect, useState } from 'react';
import { api } from '@/api.js';
import CancelBooking from '@/components/CancelBooking.jsx';
import { ErrorState, Loading } from '@/components/Status.jsx';
import { Button } from '@/components/ui/button';
import { addDays, formatDayLong, formatDayMonth, slotLabel, todayISO, weekDays } from '@/booking-utils.js';

export default function AdminBookings() {
  const [from, setFrom] = useState(todayISO);
  const [state, setState] = useState({ status: 'loading', from: '', rows: [], error: '' });
  const [version, setVersion] = useState(0);
  const refresh = () => setVersion((n) => n + 1);

  useEffect(() => {
    let live = true;
    api(`/admin/bookings?from=${from}&days=7`)
      .then((r) => live && setState({ status: 'ready', from, rows: r.bookings, error: '' }))
      .catch((e) => live && setState({ status: 'error', from, rows: [], error: e.message }));
    return () => {
      live = false;
    };
  }, [from, version]);

  const ready = state.status === 'ready' && state.from === from;
  const days = weekDays(from).filter((d) => state.rows.some((b) => b.date === d));

  return (
    <>
      <div className="mb-6 grid gap-2">
        <h1 className="text-3xl font-bold tracking-tight">Bookings</h1>
        <p className="max-w-[60ch] text-muted-foreground">Everything booked this week, with who booked it. You can cancel any booking.</p>
      </div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="font-bold">{formatDayMonth(from)} to {formatDayMonth(addDays(from, 6))}</p>
        <div className="flex gap-2">
          <Button variant="outline" className="border-input" onClick={() => setFrom(addDays(from, -7))}>Earlier week</Button>
          <Button variant="outline" className="border-input" onClick={() => setFrom(todayISO())}>Today</Button>
          <Button variant="outline" className="border-input" onClick={() => setFrom(addDays(from, 7))}>Later week</Button>
        </div>
      </div>
      {(state.status === 'loading' || (state.status === 'ready' && !ready)) && <Loading label="Loading bookings" />}
      {state.status === 'error' && <ErrorState message={state.error} onRetry={refresh} />}
      {ready && days.length === 0 && <p className="py-6 text-muted-foreground">No bookings in this week.</p>}
      {ready && days.map((d) => (
        <section key={d} className="mb-6">
          <h2 className="mb-2 text-xl font-bold">{formatDayLong(d)}</h2>
          <ul>
            {state.rows.filter((b) => b.date === d).map((b) => (
              <li key={b.id} className="flex flex-wrap items-center justify-between gap-3 border-t py-4 last:border-b">
                <div>
                  <p className="font-bold">{slotLabel(b)} · {b.resource.name}</p>
                  <p className="text-muted-foreground">
                    {b.user.name} ({b.user.email}) · {b.status === 'CANCELLED' ? 'Cancelled' : 'Confirmed'}
                  </p>
                </div>
                {b.status === 'CONFIRMED' && (
                  <CancelBooking booking={b} who={b.user.name} endpoint={`/admin/bookings/${b.id}/cancel`} onDone={refresh} />
                )}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}
