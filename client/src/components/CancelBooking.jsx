import { useState } from 'react';
import { api } from '@/api.js';
import {
  AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { formatDayShort, slotLabel } from '@/booking-utils.js';

export default function CancelBooking({ booking, endpoint, who, onDone }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const what = `${booking.resource.name}, ${formatDayShort(booking.date)}, ${slotLabel(booking)}`;

  async function cancel() {
    setBusy(true);
    setError('');
    try {
      await api(endpoint, { method: 'PATCH' });
      setOpen(false);
      onDone();
    } catch (e) {
      if (e.status === 404 || e.status === 409) {
        setOpen(false);
        onDone();
      } else {
        setError(e.message);
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <AlertDialog open={open} onOpenChange={(o) => !busy && setOpen(o)}>
      <AlertDialogTrigger asChild>
        <Button variant="outline" className="border-destructive/50 text-destructive" aria-label={`Cancel booking: ${what}`}>
          Cancel
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Cancel this booking?</AlertDialogTitle>
          <AlertDialogDescription>
            {what}{who ? `, booked by ${who}` : ''}. The slot becomes free for others straight away.
          </AlertDialogDescription>
        </AlertDialogHeader>
        {error && (
          <Alert variant="destructive" className="border-destructive/40 bg-red-50">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        <AlertDialogFooter>
          <AlertDialogCancel className="min-h-11" disabled={busy}>Keep booking</AlertDialogCancel>
          <Button variant="destructive" className="min-h-11" onClick={cancel} disabled={busy}>
            {busy ? 'Cancelling…' : 'Cancel booking'}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
