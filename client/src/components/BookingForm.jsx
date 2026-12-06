import { useState } from 'react';
import { api } from '@/api.js';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { CLOSE, clashes, endTimes, formatDayShort, startTimes, toMin, toTime } from '@/booking-utils.js';

// The parent gives this form key={day}, so changing the day starts it fresh.
export default function BookingForm({ resources, day, bookings, onChanged }) {
  const [resourceId, setResourceId] = useState('');
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);

  const starts = startTimes(day);
  const startVal = starts.includes(start) ? start : '';
  const ends = endTimes(startVal);
  const endVal = ends.includes(end) ? end : '';
  const resource = resources.find((r) => String(r.id) === resourceId);
  const clash = Boolean(resource && startVal && endVal && clashes(bookings, resource.id, startVal, endVal));
  const ready = Boolean(resource && startVal && endVal && !clash);

  function pickStart(value) {
    setStart(value);
    setEnd(toTime(Math.min(toMin(value) + 60, CLOSE)));
  }

  async function submit(e) {
    e.preventDefault();
    if (!ready || busy) return;
    setBusy(true);
    setMessage(null);
    try {
      await api('/bookings', {
        method: 'POST',
        body: { resourceId: resource.id, date: day, startTime: startVal, endTime: endVal },
      });
      setMessage({ ok: true, text: `Booked ${resource.name}, ${formatDayShort(day)}, ${startVal}–${endVal}.` });
      setStart('');
      setEnd('');
      onChanged();
    } catch (err) {
      setMessage({ ok: false, text: err.message });
      if (err.status === 409) onChanged();
    } finally {
      setBusy(false);
    }
  }

  if (starts.length === 0) {
    return <p className="max-w-[52ch] text-muted-foreground">There are no slots left today. Pick another day.</p>;
  }

  return (
    <form onSubmit={submit} className="grid max-w-md gap-4">
      <div className="grid gap-1.5">
        <Label htmlFor="resource">What do you need?</Label>
        <Select value={resourceId} onValueChange={setResourceId}>
          <SelectTrigger id="resource" className="w-full text-base">
            <SelectValue placeholder="Choose a device or lab" />
          </SelectTrigger>
          <SelectContent>
            {resources.map((r) => <SelectItem key={r.id} value={String(r.id)}>{r.name}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="grid gap-1.5">
          <Label htmlFor="start">From</Label>
          <Select value={startVal} onValueChange={pickStart}>
            <SelectTrigger id="start" className="w-full text-base"><SelectValue placeholder="Start" /></SelectTrigger>
            <SelectContent>{starts.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="end">Until</Label>
          <Select value={endVal} onValueChange={setEnd} disabled={!startVal}>
            <SelectTrigger id="end" className="w-full text-base"><SelectValue placeholder="End" /></SelectTrigger>
            <SelectContent>{ends.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
          </Select>
        </div>
      </div>
      <p className="text-sm text-muted-foreground">Up to 3 hours at a time, and up to 3 upcoming bookings each.</p>
      {clash && <p role="status" className="font-bold text-destructive">That time is already booked. Pick another time or item.</p>}
      {message && !message.ok && (
        <Alert variant="destructive" className="border-destructive/40 bg-red-50"><AlertDescription>{message.text}</AlertDescription></Alert>
      )}
      {message?.ok && <p role="status" className="font-bold text-primary">{message.text}</p>}
      <Button type="submit" className="min-h-11 justify-self-start" disabled={!ready || busy}>
        {busy ? 'Booking…' : 'Book this slot'}
      </Button>
    </form>
  );
}
