import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '@/api.js';
import { ErrorState, Loading } from '@/components/Status.jsx';
import StatusBadge from '@/components/StatusBadge.jsx';
import { Button } from '@/components/ui/button';
import { FUND_TYPES, formatDate, isMoneyType, kes } from '@/format.js';

const FILTERS = [
  { value: 'SUBMITTED', label: 'Waiting for review' },
  { value: 'UNDER_REVIEW', label: 'Under review' },
  { value: 'APPROVED', label: 'To pay out' },
  { value: 'ALL', label: 'All' },
];
const PAGE_SIZE = 10;

export default function Review() {
  const [filter, setFilter] = useState('SUBMITTED');
  const [page, setPage] = useState(1);
  const [counts, setCounts] = useState({});
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState({ status: 'loading', data: [], meta: null, error: '' });

  useEffect(() => {
    api('/funds/summary').then((s) => setCounts(s.applicationsByStatus ?? {})).catch(() => {});
  }, [attempt]);

  useEffect(() => {
    let live = true;
    const q = new URLSearchParams({ page: String(page), limit: String(PAGE_SIZE) });
    if (filter !== 'ALL') q.set('status', filter);
    setState((s) => ({ ...s, status: 'loading' }));
    api(`/admin/applications?${q}`)
      .then((res) => live && setState({ status: 'ready', data: res.data, meta: res.meta, error: '' }))
      .catch((e) => live && setState({ status: 'error', data: [], meta: null, error: e.message }));
    return () => {
      live = false;
    };
  }, [filter, page, attempt]);

  const choose = (value) => {
    setFilter(value);
    setPage(1);
  };

  return (
    <>
      <div className="mb-6 grid gap-2">
        <h1 className="text-3xl font-bold tracking-tight">Review applications</h1>
        <p className="max-w-[60ch] text-muted-foreground">Open an application to read it, then start the review, approve it or reject it. Every change is recorded in the applicant's history.</p>
      </div>

      <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="Filter applications">
        {FILTERS.map((f) => (
          <Button
            key={f.value}
            type="button"
            variant="outline"
            aria-pressed={filter === f.value}
            onClick={() => choose(f.value)}
            className="border-input aria-pressed:border-primary aria-pressed:bg-secondary aria-pressed:text-secondary-foreground"
          >
            {f.label}
            {f.value !== 'ALL' && counts[f.value] != null && <span className="tabular-nums text-muted-foreground"> ({counts[f.value]})</span>}
          </Button>
        ))}
      </div>

      {state.status === 'loading' && <Loading label="Loading applications" />}
      {state.status === 'error' && <ErrorState message={state.error} onRetry={() => setAttempt((n) => n + 1)} />}
      {state.status === 'ready' && state.data.length === 0 && (
        <div className="grid max-w-[52ch] gap-2 py-8">
          <h2 className="text-xl font-bold">Nothing here</h2>
          <p className="text-muted-foreground">There are no applications in this list right now.</p>
        </div>
      )}
      {state.status === 'ready' && state.data.length > 0 && (
        <>
          <ul>
            {state.data.map((a) => (
              <li key={a.id} className="relative grid gap-1.5 border-t py-5 last:border-b">
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                  <h2 className="text-lg font-bold leading-snug">
                    <Link to={`/review/${a.id}`} className="after:absolute after:inset-0">
                      {a.user.name}<span className="font-normal text-muted-foreground"> for {a.fund.title}</span>
                    </Link>
                  </h2>
                  <StatusBadge status={a.status} fundType={a.fund.type} />
                </div>
                <p className="text-sm text-muted-foreground">
                  {FUND_TYPES[a.fund.type]}
                  {isMoneyType(a.fund.type) && <> · Requested {kes(a.amountRequested)}</>}
                  {' '}· Applied {formatDate(a.createdAt)}
                </p>
              </li>
            ))}
          </ul>
          <nav className="mt-4 flex items-center justify-between gap-3" aria-label="Pages">
            <Button type="button" variant="outline" className="border-input" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</Button>
            <p className="text-muted-foreground tabular-nums">Page {state.meta.page} of {Math.max(state.meta.totalPages, 1)}</p>
            <Button type="button" variant="outline" className="border-input" disabled={page >= state.meta.totalPages} onClick={() => setPage((p) => p + 1)}>Next</Button>
          </nav>
        </>
      )}
    </>
  );
}
