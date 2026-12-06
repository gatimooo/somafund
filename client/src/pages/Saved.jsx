import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '@/api.js';
import { useAuth } from '@/auth.jsx';
import { useSaved } from '@/saved.jsx';
import FundRow from '@/components/FundRow.jsx';
import { ErrorState, Loading } from '@/components/Status.jsx';
import { Button } from '@/components/ui/button';

export default function Saved() {
  const { user, ready } = useAuth();
  const { ids, error: saveError } = useSaved();
  const [state, setState] = useState({ status: 'loading', funds: [], error: '' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!user) return;
    let live = true;
    setState((s) => ({ ...s, status: 'loading' }));
    api('/saved')
      .then((funds) => live && setState({ status: 'ready', funds, error: '' }))
      .catch((e) => live && setState({ status: 'error', funds: [], error: e.message }));
    return () => {
      live = false;
    };
  }, [user, attempt]);

  if (!ready) return <Loading label="Loading" />;

  if (!user) {
    return (
      <div className="grid max-w-[52ch] justify-items-start gap-3 py-8">
        <h1 className="text-3xl font-bold tracking-tight">Your shortlist</h1>
        <p className="text-muted-foreground">Sign in to keep a shortlist of funds you want to come back to.</p>
        <Button asChild className="min-h-11">
          <Link to="/login" state={{ from: '/saved' }}>Sign in</Link>
        </Button>
      </div>
    );
  }

  // Unsaving removes the row at once, without waiting for another request.
  const visible = state.funds.filter((f) => ids.has(f.id));

  return (
    <>
      <div className="mb-6 grid gap-2">
        <h1 className="text-3xl font-bold tracking-tight">Your shortlist</h1>
        <p className="max-w-[60ch] text-muted-foreground">
          Funds you saved to look at again. They are kept on your account, so they follow you to any device.
        </p>
      </div>
      {saveError && <ErrorState message={saveError} />}
      {state.status === 'loading' && <Loading label="Loading your shortlist" />}
      {state.status === 'error' && <ErrorState message={state.error} onRetry={() => setAttempt((n) => n + 1)} />}
      {state.status === 'ready' && visible.length === 0 && (
        <div className="grid max-w-[52ch] justify-items-start gap-3 py-8">
          <h2 className="text-xl font-bold">Nothing saved yet</h2>
          <p className="text-muted-foreground">Use the Save button on any fund and it will appear here.</p>
          <Button asChild className="min-h-11">
            <Link to="/">Browse funds</Link>
          </Button>
        </div>
      )}
      {state.status === 'ready' && visible.length > 0 && (
        <ul>
          {visible.map((f) => <FundRow key={f.id} fund={f} />)}
        </ul>
      )}
    </>
  );
}
