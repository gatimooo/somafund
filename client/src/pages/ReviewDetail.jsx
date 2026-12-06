import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '@/api.js';
import DecisionDialog from '@/components/DecisionDialog.jsx';
import { ErrorState, Loading, Notice } from '@/components/Status.jsx';
import StatusBadge from '@/components/StatusBadge.jsx';
import Timeline from '@/components/Timeline.jsx';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { FUND_TYPES, formatDate, isMoneyType, kes, statusLabel } from '@/format.js';

// The server enforces these rules; the screen only offers moves that can succeed.
const NEXT = {
  SUBMITTED: ['UNDER_REVIEW', 'REJECTED'],
  UNDER_REVIEW: ['APPROVED', 'REJECTED'],
  APPROVED: ['DISBURSED'],
};

function actionFor(status, money) {
  switch (status) {
    case 'UNDER_REVIEW':
      return { status, label: 'Start review' };
    case 'APPROVED':
      return {
        status,
        label: 'Approve',
        title: 'Approve this application',
        description: (a) => `${a.user.name} will see this decision straight away.`,
        confirm: 'Approve',
        amount: money,
        note: { label: 'Note for the applicant (optional)', help: 'Shown in their history.' },
      };
    case 'REJECTED':
      return {
        status,
        label: 'Reject',
        title: 'Reject this application',
        description: (a) => `${a.user.name} will see this reason. This cannot be undone.`,
        confirm: 'Reject application',
        destructive: true,
        note: { label: 'Reason for the applicant', required: true, help: 'Say what is missing or why it does not fit, so they know what to do next.' },
      };
    default:
      return {
        status,
        label: money ? 'Mark as paid out' : 'Mark as handed over',
        title: money ? 'Mark as paid out' : 'Mark as handed over',
        description: (a) => `${a.user.name} will see that the support has been given. This cannot be undone.`,
        confirm: money ? 'Mark as paid out' : 'Mark as handed over',
        note: { label: 'Note for the applicant (optional)', help: money ? 'For example, the payment reference.' : 'For example, where and when to collect it.' },
      };
  }
}

export default function ReviewDetail() {
  const { id } = useParams();
  const [state, setState] = useState({ status: 'loading', app: null, fund: null, error: '' });
  const [attempt, setAttempt] = useState(0);
  const [action, setAction] = useState(null);
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [directError, setDirectError] = useState('');

  useEffect(() => {
    let live = true;
    api(`/admin/applications/${id}`)
      .then(async (app) => ({ app, fund: await api(`/funds/${app.fund.id}`) }))
      .then(({ app, fund }) => live && setState({ status: 'ready', app, fund, error: '' }))
      .catch((e) => live && setState({ status: 'error', app: null, fund: null, error: e.status === 404 ? 'We could not find that application.' : e.message }));
    return () => {
      live = false;
    };
  }, [id, attempt]);

  if (state.status === 'loading') return <Loading label="Loading the application" />;
  if (state.status === 'error') return <ErrorState message={state.error} onRetry={() => setAttempt((n) => n + 1)} />;

  const { app: a, fund } = state;
  const money = isMoneyType(a.fund.type);
  const moves = NEXT[a.status] ?? [];

  // Sends the change, then refreshes the fund so the budget shown is current.
  const change = async (payload) => {
    const updated = await api(`/admin/applications/${id}/status`, { method: 'PATCH', body: payload });
    const freshFund = await api(`/funds/${a.fund.id}`).catch(() => fund);
    setState({ status: 'ready', app: updated, fund: freshFund, error: '' });
    setNotice(`Status changed to ${statusLabel(payload.status, a.fund.type).toLowerCase()}.`);
    setAction(null);
  };

  const startDirect = async (target) => {
    setBusy(true);
    setDirectError('');
    try {
      await change({ status: target });
    } catch (e) {
      setDirectError(e.message);
    } finally {
      setBusy(false);
    }
  };

  const onPick = (target) => {
    const cfg = actionFor(target, money);
    if (target === 'UNDER_REVIEW') startDirect(target);
    else setAction(cfg);
  };

  return (
    <div className="grid max-w-2xl gap-6">
      {notice && <Notice>{notice}</Notice>}
      <div className="grid gap-2">
        <Link to="/review" className="w-fit text-sm font-bold text-primary underline underline-offset-4">All applications</Link>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <h1 className="text-3xl font-bold leading-tight tracking-tight">{a.user.name}</h1>
          <StatusBadge status={a.status} fundType={a.fund.type} />
        </div>
        <p className="text-muted-foreground">
          Applied for {a.fund.title} on {formatDate(a.createdAt)} ·{' '}
          <a className="font-bold text-primary underline underline-offset-4" href={`mailto:${a.user.email}`}>{a.user.email}</a>
        </p>
      </div>

      <dl className="flex flex-wrap gap-x-8 gap-y-3 border-y py-4">
        <div>
          <dt className="text-sm text-muted-foreground">Fund</dt>
          <dd className="font-bold">{FUND_TYPES[a.fund.type]}</dd>
        </div>
        {money && (
          <div>
            <dt className="text-sm text-muted-foreground">Asked for</dt>
            <dd className="font-bold tabular-nums">{kes(a.amountRequested)}</dd>
          </div>
        )}
        {money && a.amountAwarded != null && (
          <div>
            <dt className="text-sm text-muted-foreground">Awarded</dt>
            <dd className="font-bold tabular-nums">{kes(a.amountAwarded)}</dd>
          </div>
        )}
        {money && (
          <div>
            <dt className="text-sm text-muted-foreground">Fund budget left</dt>
            <dd className="font-bold tabular-nums">{kes(fund.budgetRemaining)}</dd>
          </div>
        )}
      </dl>

      <section aria-labelledby="reason-heading" className="grid gap-1">
        <h2 id="reason-heading" className="text-lg font-bold">Why they need it</h2>
        <p className="max-w-[60ch] whitespace-pre-wrap">{a.reason}</p>
      </section>

      <section aria-labelledby="decision-heading" className="grid gap-3 border-y py-5">
        <h2 id="decision-heading" className="text-lg font-bold">Decision</h2>
        {moves.length === 0 ? (
          <p className="text-muted-foreground">This application is finished, so there is nothing more to do.</p>
        ) : (
          <div className="flex flex-wrap gap-3">
            {moves.map((target) => {
              const cfg = actionFor(target, money);
              return (
                <Button
                  key={target}
                  type="button"
                  variant={target === 'REJECTED' ? 'outline' : 'default'}
                  className={target === 'REJECTED' ? 'min-h-11 border-destructive/50 text-destructive' : 'min-h-11'}
                  disabled={busy}
                  onClick={() => onPick(target)}
                >
                  {busy && target === 'UNDER_REVIEW' ? 'Starting…' : cfg.label}
                </Button>
              );
            })}
          </div>
        )}
        {directError && (
          <Alert variant="destructive" className="border-destructive/40 bg-red-50">
            <AlertDescription>{directError}</AlertDescription>
          </Alert>
        )}
      </section>

      <section aria-labelledby="history-heading" className="grid gap-3">
        <h2 id="history-heading" className="text-lg font-bold">History</h2>
        <Timeline events={a.events} fundType={a.fund.type} />
      </section>

      {action && <DecisionDialog key={action.status} config={action} app={a} fund={fund} onClose={() => setAction(null)} onSubmit={change} />}
    </div>
  );
}
