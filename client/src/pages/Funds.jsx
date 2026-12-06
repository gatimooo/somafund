import { useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { api } from '@/api.js';
import { FUND_TYPES, kes } from '@/format.js';
import { useSaved } from '@/saved.jsx';
import FundRow from '@/components/FundRow.jsx';
import { ErrorState, Loading } from '@/components/Status.jsx';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

function Ledger() {
  const [s, setS] = useState(null);
  useEffect(() => {
    api('/funds/summary').then(setS).catch(() => setS(null));
  }, []);
  if (!s) return null;
  const pct = s.budgetTotal > 0 ? Math.round((s.budgetCommitted / s.budgetTotal) * 100) : 0;
  return (
    <section aria-label="Where the money stands" className="grid gap-3 border-y py-4">
      <p className="max-w-[62ch]">
        <strong>{kes(s.budgetCommitted)}</strong> has been awarded so far, out of {kes(s.budgetTotal)} across {s.funds} funds.{' '}
        <strong>{kes(s.budgetRemaining)}</strong> is still available.
      </p>
      <div className="h-1.5 max-w-md overflow-hidden rounded-full bg-muted" aria-hidden="true">
        <div className="h-full bg-primary" style={{ width: `${pct}%` }} />
      </div>
    </section>
  );
}

export default function Funds() {
  const [search, setSearch] = useState('');
  const [debounced, setDebounced] = useState('');
  const [type, setType] = useState('ALL');
  const [openOnly, setOpenOnly] = useState(true);
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState({ status: 'loading', funds: [], error: '' });
  const { error: saveError } = useSaved();

  useEffect(() => {
    const t = setTimeout(() => setDebounced(search.trim()), 300);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    const ctrl = new AbortController();
    setState((s) => ({ ...s, status: 'loading' }));
    const q = new URLSearchParams();
    if (debounced) q.set('search', debounced);
    if (type !== 'ALL') q.set('type', type);
    if (openOnly) q.set('openOnly', 'true');
    api(`/funds?${q}`, { signal: ctrl.signal })
      .then((funds) => setState({ status: 'ready', funds, error: '' }))
      .catch((e) => {
        if (e.name !== 'AbortError') setState({ status: 'error', funds: [], error: e.message });
      });
    return () => ctrl.abort();
  }, [debounced, type, openOnly, attempt]);

  const clear = () => {
    setSearch('');
    setType('ALL');
    setOpenOnly(true);
  };

  return (
    <>
      <div className="mb-6 grid gap-2">
        <h1 className="text-[clamp(1.625rem,1.3rem+1.4vw,2.125rem)] font-bold leading-tight tracking-tight">Funds you can apply for</h1>
        <p className="max-w-[60ch] text-muted-foreground">
          Stipends, exam fees, and shared devices and labs, run by a local fund. Every decision is recorded where you can see it.
        </p>
      </div>

      <Ledger />

      <form className="mb-2 mt-6 grid gap-x-4 gap-y-4 sm:grid-cols-[2fr_1fr]" role="search" onSubmit={(e) => e.preventDefault()}>
        <div className="grid gap-1.5">
          <Label htmlFor="search" className="text-base font-bold">Search funds</Label>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-[18px] -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input
              id="search"
              type="search"
              className="pl-10 text-base"
              value={search}
              maxLength={100}
              placeholder="Laptop, exam, bursary"
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="type" className="text-base font-bold">Type</Label>
          <Select value={type} onValueChange={setType}>
            <SelectTrigger id="type" className="w-full text-base">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem className="min-h-11" value="ALL">All types</SelectItem>
              {Object.entries(FUND_TYPES).map(([value, label]) => (
                <SelectItem className="min-h-11" key={value} value={value}>{label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex min-h-11 items-center gap-2.5 sm:col-span-2">
          <Checkbox id="open-only" checked={openOnly} onCheckedChange={(v) => setOpenOnly(v === true)} />
          <Label htmlFor="open-only" className="min-h-11 cursor-pointer text-base font-normal">
            Open for applications only
          </Label>
        </div>
      </form>

      {saveError && <ErrorState message={saveError} />}

      <section aria-label="Funds" aria-busy={state.status === 'loading'}>
        {state.status === 'loading' && <Loading label="Loading funds" />}
        {state.status === 'error' && <ErrorState message={state.error} onRetry={() => setAttempt((n) => n + 1)} />}
        {state.status === 'ready' && state.funds.length === 0 && (
          <div className="grid max-w-[52ch] justify-items-start gap-3 py-8">
            <h2 className="text-xl font-bold">No funds match</h2>
            <p className="text-muted-foreground">Try a different word, or show every type of fund.</p>
            <Button type="button" variant="outline" className="border-input" onClick={clear}>Clear filters</Button>
          </div>
        )}
        {state.status === 'ready' && state.funds.length > 0 && (
          <>
            <p className="mb-1 mt-4 text-muted-foreground" aria-live="polite">
              {state.funds.length} {state.funds.length === 1 ? 'fund' : 'funds'}
            </p>
            <ul>
              {state.funds.map((f) => <FundRow key={f.id} fund={f} />)}
            </ul>
          </>
        )}
      </section>
    </>
  );
}
