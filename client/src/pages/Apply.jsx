import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '@/api.js';
import { useAuth } from '@/auth.jsx';
import { ErrorState, Loading, Notice } from '@/components/Status.jsx';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { FUND_TYPES, closesIn, formatDate, isMoneyType, isOpenFund, kes } from '@/format.js';

const MIN_REASON = 20;
const MAX_REASON = 1000;

export default function Apply() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [state, setState] = useState({ status: 'loading', fund: null, error: '' });
  const [attempt, setAttempt] = useState(0);
  const [amount, setAmount] = useState('');
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);

  useEffect(() => {
    let live = true;
    api(`/funds/${id}`)
      .then((fund) => live && setState({ status: 'ready', fund, error: '' }))
      .catch((e) => live && setState({ status: 'error', fund: null, error: e.status === 404 ? 'That fund does not exist.' : e.message }));
    return () => {
      live = false;
    };
  }, [id, attempt]);

  if (state.status === 'loading') return <Loading label="Loading the fund" />;
  if (state.status === 'error') return <ErrorState message={state.error} onRetry={() => setAttempt((n) => n + 1)} />;

  const { fund } = state;
  const money = isMoneyType(fund.type);
  const open = isOpenFund(fund);

  if (user.role === 'OFFICER') {
    return (
      <div className="grid max-w-[52ch] gap-3 py-4">
        <h1 className="text-3xl font-bold tracking-tight">{fund.title}</h1>
        <Notice>Officer accounts review applications, so they cannot apply. Use a learner account to apply.</Notice>
        <Button asChild variant="outline" className="w-fit border-input"><Link to="/">Back to funds</Link></Button>
      </div>
    );
  }

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    const text = reason.trim();
    let amountRequested;
    if (money) {
      amountRequested = Number(amount);
      if (!Number.isInteger(amountRequested) || amountRequested < 1 || amountRequested > fund.maxAward) {
        setError(`Enter a whole amount between 1 and ${kes(fund.maxAward)}.`);
        return;
      }
    }
    if (text.length < MIN_REASON) {
      setError(`Please explain your need in at least ${MIN_REASON} characters. You have written ${text.length}.`);
      return;
    }
    setPending(true);
    try {
      const created = await api('/applications', {
        method: 'POST',
        body: { fundId: fund.id, reason: text, ...(money && { amountRequested }) },
      });
      navigate(`/applications/${created.id}`, {
        replace: true,
        state: { notice: 'Application submitted. You can follow every step of it on this page.' },
      });
    } catch (err) {
      setError(err.message);
      setPending(false);
    }
  };

  return (
    <div className="grid max-w-xl gap-5">
      <div className="grid gap-2">
        <p className="text-muted-foreground">{FUND_TYPES[fund.type]}</p>
        <h1 className="text-3xl font-bold leading-tight tracking-tight">{fund.title}</h1>
        <p className="text-muted-foreground">{fund.description}</p>
        <p className="font-bold tabular-nums">
          Closes {formatDate(fund.deadline)} <span className="font-normal text-muted-foreground">({closesIn(fund.deadline)})</span>
        </p>
      </div>

      {!open ? (
        <Notice>This fund is no longer accepting applications.</Notice>
      ) : (
        <form onSubmit={submit} className="grid gap-5" noValidate>
          {money && (
            <div className="grid gap-1.5">
              <Label htmlFor="amount" className="text-base font-bold">Amount you need (KES)</Label>
              <Input
                id="amount"
                inputMode="numeric"
                autoComplete="off"
                className="max-w-48 text-base"
                value={amount}
                onChange={(e) => setAmount(e.target.value.replace(/\D/g, ''))}
                aria-describedby="amount-hint"
              />
              <p id="amount-hint" className="text-sm text-muted-foreground">The most this fund gives is {kes(fund.maxAward)}.</p>
            </div>
          )}
          <div className="grid gap-1.5">
            <Label htmlFor="reason" className="text-base font-bold">Why do you need this?</Label>
            <Textarea
              id="reason"
              className="min-h-32"
              maxLength={MAX_REASON}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              aria-describedby="reason-hint"
            />
            <p id="reason-hint" className="flex justify-between gap-4 text-sm text-muted-foreground">
              <span>Say what you study, and what this would let you do. At least {MIN_REASON} characters.</span>
              <span className="tabular-nums">{reason.length}/{MAX_REASON}</span>
            </p>
          </div>
          {error && (
            <Alert variant="destructive" className="border-destructive/40 bg-red-50">
              <AlertDescription>
                {error}
                {error.includes('already applied') && (
                  <Link className="font-bold underline underline-offset-4" to="/applications">See your applications</Link>
                )}
              </AlertDescription>
            </Alert>
          )}
          <div className="flex flex-wrap gap-3">
            <Button type="submit" size="lg" className="text-base" disabled={pending}>
              {pending ? 'Submitting…' : 'Submit application'}
            </Button>
            <Button asChild variant="outline" size="lg" className="border-input text-base">
              <Link to="/">Back to funds</Link>
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
