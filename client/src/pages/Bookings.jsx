import { useEffect, useState } from 'react';
import { api } from '@/api.js';
import { useAuth } from '@/auth.jsx';
import BookingForm from '@/components/BookingForm.jsx';
import DayTimeline from '@/components/DayTimeline.jsx';
import MyBookings from '@/components/MyBookings.jsx';
import { ErrorState, Loading } from '@/components/Status.jsx';
import { Button } from '@/components/ui/button';
import AdminBookings from '@/pages/AdminBookings.jsx';
import {
  MAX_AHEAD, addDays, firstOpenDay, formatDayLong, formatDayMonth, formatWeekday,
  isSunday, todayISO, weekDays,
} from '@/booking-utils.js';

export default function Bookings() {
  const { user } = useAuth();
  return user?.role === 'OFFICER' ? <AdminBookings /> : <LearnerBookings />;
}

function LearnerBookings() {
  const today = todayISO();
  const last = addDays(today, MAX_AHEAD);
  const [weekStart, setWeekStart] = useState(today);
  const [day, setDay] = useState(() => firstOpenDay(today));
  const [resources, setResources] = useState({ status: 'loading', rows: [], error: '' });
  const [cal, setCal] = useState({ status: 'loading', from: '', rows: [], error: '' });
  const [mine, setMine] = useState({ status: 'loading', rows: [], error: '' });
  const [version, setVersion] = useState(0);
  const refresh = () => setVersion((n) => n + 1);

  useEffect(() => {
    let live = true;
    api('/resources')
      .then((rows) => live && setResources({ status: 'ready', rows, error: '' }))
      .catch((e) => live && setResources({ status: 'error', rows: [], error: e.message }));
    api('/bookings/mine')
      .then((rows) => live && setMine({ status: 'ready', rows, error: '' }))
      .catch((e) => live && setMine({ status: 'error', rows: [], error: e.message }));
    return () => {
      live = false;
    };
  }, [version]);

  useEffect(() => {
    let live = true;
    api(`/bookings/calendar?from=${weekStart}&days=7`)
      .then((r) => live && setCal({ status: 'ready', from: weekStart, rows: r.bookings, error: '' }))
      .catch((e) => live && setCal({ status: 'error', from: weekStart, rows: [], error: e.message }));
    return () => {
      live = false;
    };
  }, [weekStart, version]);

  const go = (start) => {
    setWeekStart(start);
    setDay(firstOpenDay(start));
  };
  const dayRows = cal.rows.filter((b) => b.date === day);
  const calReady = cal.status === 'ready' && cal.from === weekStart;

  return (
    <>
      <div className="mb-6 grid gap-2">
        <h1 className="text-3xl font-bold tracking-tight">Book a device or lab</h1>
        <p className="max-w-[60ch] text-muted-foreground">
          Open Monday to Saturday, 08:00 to 18:00. Pick a day, see what is free, then book a slot.
        </p>
      </div>

      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="text-xl font-bold">Pick a day</h2>
        <div className="flex gap-2">
          <Button variant="outline" className="border-input" disabled={weekStart <= today} onClick={() => go(addDays(weekStart, -7) < today ? today : addDays(weekStart, -7))}>
            Earlier
          </Button>
          <Button variant="outline" className="border-input" disabled={addDays(weekStart, 7) > last} onClick={() => go(addDays(weekStart, 7))}>
            Later
          </Button>
        </div>
      </div>
      <ul className="mb-8 grid grid-cols-4 gap-2 sm:grid-cols-7">
        {weekDays(weekStart).map((d) => {
          const closed = isSunday(d);
          const off = closed || d > last;
          const count = cal.rows.filter((b) => b.date === d).length;
          return (
            <li key={d}>
              <Button
                variant={d === day ? 'default' : 'outline'}
                className="h-auto min-h-16 w-full flex-col gap-0 border-input px-1 py-2"
                disabled={off}
                aria-pressed={d === day}
                onClick={() => setDay(d)}
              >
                <span className="font-bold">{formatWeekday(d)} {formatDayMonth(d)}</span>
                <span className="text-sm font-normal">{closed ? 'Closed' : calReady ? `${count} booked` : '…'}</span>
              </Button>
            </li>
          );
        })}
      </ul>

      <h2 className="mb-3 text-xl font-bold">{formatDayLong(day)}</h2>
      {(resources.status === 'loading' || (cal.status === 'loading' || (cal.status === 'ready' && !calReady))) && <Loading label="Loading the schedule" />}
      {resources.status === 'error' && <ErrorState message={resources.error} onRetry={refresh} />}
      {cal.status === 'error' && <ErrorState message={cal.error} onRetry={refresh} />}
      {resources.status === 'ready' && calReady && (
        <>
          <DayTimeline resources={resources.rows} bookings={dayRows} />
          <h2 className="mb-3 mt-10 text-xl font-bold">Book a slot</h2>
          <BookingForm key={day} resources={resources.rows} day={day} bookings={dayRows} onChanged={refresh} />
        </>
      )}

      <h2 className="mb-3 mt-10 text-xl font-bold">Your bookings</h2>
      <MyBookings state={mine} onChanged={refresh} />
    </>
  );
}
