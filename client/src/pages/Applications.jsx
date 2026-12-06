import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '@/api.js';
import { ErrorState, Loading } from '@/components/Status.jsx';
import StatusBadge from '@/components/StatusBadge.jsx';
import { Button } from '@/components/ui/button';
import { FUND_TYPES, STATUS_HELP, formatDate, isMoneyType, kes } from '@/format.js';

export default function Applications() {
  const [state, setState] = useState({ status: 'loading', apps: [], error: '' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let live = true;
    api('/applications/mine')
      .then((apps) => live && setState({ status: 'ready', apps, error: '' }))
      .catch((e) => live && setState({ status: 'error', apps: [], error: e.message }));
    return () => {
      live = false;
    };
  }, [attempt]);

  return (
    <>
      <div className="mb-6 grid gap-2">
        <h1 className="text-3xl font-bold tracking-tight">Your applications</h1>
        <p className="max-w-[60ch] text-muted-foreground">Every step of every application is recorded here, with the date and any note from the fund.</p>
      </div>
      {state.status === 'loading' && <Loading label="Loading your applications" />}
      {state.status === 'error' && <ErrorState message={state.error} onRetry={() => setAttempt((n) => n + 1)} />}
      {state.status === 'ready' && state.apps.length === 0 && (
        <div className="grid max-w-[52ch] justify-items-start gap-3 py-8">
          <h2 className="text-xl font-bold">No applications yet</h2>
          <p className="text-muted-foreground">Find a fund you qualify for and apply. It takes a few minutes.</p>
          <Button asChild className="min-h-11"><Link to="/">Browse funds</Link></Button>
        </div>
      )}
      {state.status === 'ready' && state.apps.length > 0 && (
        <ul>
          {state.apps.map((a) => (
            <li key={a.id} className="relative grid gap-1.5 border-t py-5 last:border-b">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                <h2 className="text-lg font-bold leading-snug">
                  <Link to={`/applications/${a.id}`} className="after:absolute after:inset-0">{a.fund.title}</Link>
                </h2>
                <StatusBadge status={a.status} fundType={a.fund.type} />
              </div>
              <p className="text-muted-foreground">{STATUS_HELP[a.status]}</p>
              <p className="text-sm text-muted-foreground">
                {FUND_TYPES[a.fund.type]}
                {isMoneyType(a.fund.type) && <> · Requested {kes(a.amountRequested)}</>}
                {' '}· Applied {formatDate(a.createdAt)}
              </p>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
