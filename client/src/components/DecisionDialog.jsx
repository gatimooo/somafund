import { useState } from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { kes } from '@/format.js';

// One dialog for every officer decision. Mount it with a `key` per action so its fields start empty.
export default function DecisionDialog({ config, app, fund, onClose, onSubmit }) {
  const [amount, setAmount] = useState(() =>
    config.amount ? String(Math.min(app.amountRequested, fund.maxAward)) : '',
  );
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    const trimmed = note.trim();
    if (config.note.required && !trimmed) {
      setError('Please write a reason. The applicant will see it.');
      return;
    }
    const payload = { status: config.status };
    if (trimmed) payload.note = trimmed;
    if (config.amount) {
      const n = Number(amount);
      if (!Number.isInteger(n) || n < 1 || n > fund.maxAward) {
        setError(`Enter a whole amount between 1 and ${kes(fund.maxAward)}.`);
        return;
      }
      payload.amountAwarded = n;
    }
    setPending(true);
    try {
      await onSubmit(payload);
    } catch (err) {
      setError(err.message);
      setPending(false);
    }
  };

  return (
    <Dialog open onOpenChange={(o) => !o && !pending && onClose()}>
      <DialogContent>
        <form onSubmit={submit} className="grid gap-4" noValidate>
          <DialogHeader>
            <DialogTitle>{config.title}</DialogTitle>
            <DialogDescription>{config.description(app)}</DialogDescription>
          </DialogHeader>
          {config.amount && (
            <div className="grid gap-1.5">
              <Label htmlFor="award" className="text-base font-bold">Amount to award (KES)</Label>
              <Input
                id="award"
                inputMode="numeric"
                autoComplete="off"
                className="max-w-48 text-base"
                value={amount}
                onChange={(e) => setAmount(e.target.value.replace(/\D/g, ''))}
                aria-describedby="award-hint"
              />
              <p id="award-hint" className="text-sm text-muted-foreground">
                They asked for {kes(app.amountRequested)}. The most this fund gives is {kes(fund.maxAward)}, and {kes(fund.budgetRemaining)} of its budget is left.
              </p>
            </div>
          )}
          <div className="grid gap-1.5">
            <Label htmlFor="decision-note" className="text-base font-bold">{config.note.label}</Label>
            <Textarea id="decision-note" className="min-h-24" maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} />
            <p className="text-sm text-muted-foreground">{config.note.help}</p>
          </div>
          {error && (
            <Alert variant="destructive" className="border-destructive/40 bg-red-50">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
          <DialogFooter>
            <Button type="button" variant="outline" className="min-h-11 border-input" onClick={onClose} disabled={pending}>Back</Button>
            <Button type="submit" variant={config.destructive ? 'destructive' : 'default'} className="min-h-11" disabled={pending}>
              {pending ? 'Saving…' : config.confirm}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
