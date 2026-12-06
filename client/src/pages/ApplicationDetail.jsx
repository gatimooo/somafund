import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { api } from '@/api.js';
import { ErrorState, Loading, Notice } from '@/components/Status.jsx';
import StatusBadge from '@/components/StatusBadge.jsx';
import Timeline from '@/components/Timeline.jsx';
import {
  AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { FUND_TYPES, STATUS_HELP, formatDate, isMoneyType, kes } from '@/format.js';

export default function ApplicationDetail() {
  const { id } = useParams();
  const location = useLocation();
  const [state, setState] = useState({ status: 'loading', app: null, error: '' });
  const [attempt, setAttempt] = useState(0);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState('');

  useEffect(() => {
    let live = true;
    api(`/applications/${id}`)
      .then((app) => live && setState({ status: 'ready', app, error: '' }))
      .catch((e) => live && setState({ status: 'error', app: null, error: e.status === 404 ? 'We could not find that application.' : e.message }));
    return () => {
      live = false;
    };
  }, [id, attempt]);

  if (state.status === 'loading') return <Loading label="Loading your application" />;
  if (state.status === 'error') return <ErrorState message={state.error} onRetry={() => setAttempt((n) => n + 1)} />;

  const a = state.app;
  const money = isMoneyType(a.fund.type);
  const cancellable = a.status === 'SUBMITTED' || a.status === 'UNDER_REVIEW';

  const cancel = async () => {
    setCancelling(true);
    setCancelError('');
    try {
      const updated = await api(`/applications/${id}/cancel`, { method: 'PATCH' });
      setState({ status: 'ready', app: updated, error: '' });
      setDialogOpen(false);
    } catch (e) {
      setCancelError(e.message);
    } finally {
      setCancelling(false);
    }
  };

  return (
    <div className="grid max-w-2xl gap-6">
      {location.state?.notice && <Notice>{location.state.notice}</Notice>}
      <div className="grid gap-2">
        <Link to="/applications" className="w-fit text-sm font-bold text-primary underline underline-offset-4">All applications</Link>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <h1 className="text-3xl font-bold leading-tight tracking-tight">{a.fund.title}</h1>
          <StatusBadge status={a.status} fundType={a.fund.type} />
        </div>
        <p className="text-muted-foreground">{STATUS_HELP[a.status]}</p>
      </div>

      <dl className="flex flex-wrap gap-x-8 gap-y-3 border-y py-4">
        <div>
          <dt className="text-sm text-muted-foreground">Type</dt>
          <dd className="font-bold">{FUND_TYPES[a.fund.type]}</dd>
        </div>
        {money && (
          <div>
            <dt className="text-sm text-muted-foreground">You asked for</dt>
            <dd className="font-bold tabular-nums">{kes(a.amountRequested)}</dd>
          </div>
        )}
        {money && a.amountAwarded != null && (
          <div>
            <dt className="text-sm text-muted-foreground">Awarded</dt>
            <dd className="font-bold tabular-nums">{kes(a.amountAwarded)}</dd>
          </div>
        )}
        <div>
          <dt className="text-sm text-muted-foreground">Applied</dt>
          <dd className="font-bold">{formatDate(a.createdAt)}</dd>
        </div>
      </dl>

      {a.officerNote && (
        <section aria-labelledby="note-heading" className="grid gap-1">
          <h2 id="note-heading" className="text-lg font-bold">Note from the fund</h2>
          <p className="max-w-[60ch]">{a.officerNote}</p>
        </section>
      )}

      <section aria-labelledby="history-heading" className="grid gap-3">
        <h2 id="history-heading" className="text-lg font-bold">History</h2>
        <Timeline events={a.events} fundType={a.fund.type} />
      </section>

      <section aria-labelledby="reason-heading" className="grid gap-1">
        <h2 id="reason-heading" className="text-lg font-bold">What you wrote</h2>
        <p className="max-w-[60ch] whitespace-pre-wrap text-muted-foreground">{a.reason}</p>
      </section>

      {cancellable && (
        <div className="border-t pt-5">
          <AlertDialog open={dialogOpen} onOpenChange={(o) => !cancelling && setDialogOpen(o)}>
            <AlertDialogTrigger asChild>
              <Button variant="outline" className="border-destructive/50 text-destructive">Cancel application</Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Cancel this application?</AlertDialogTitle>
                <AlertDialogDescription>
                  This cannot be undone, and you will not be able to apply to {a.fund.title} again.
                </AlertDialogDescription>
              </AlertDialogHeader>
              {cancelError && (
                <Alert variant="destructive" className="border-destructive/40 bg-red-50">
                  <AlertDescription>{cancelError}</AlertDescription>
                </Alert>
              )}
              <AlertDialogFooter>
                <AlertDialogCancel className="min-h-11" disabled={cancelling}>Keep application</AlertDialogCancel>
                <Button variant="destructive" className="min-h-11" onClick={cancel} disabled={cancelling}>
                  {cancelling ? 'Cancelling…' : 'Cancel application'}
                </Button>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      )}
    </div>
  );
}
