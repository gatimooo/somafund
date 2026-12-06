import { Bookmark } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/auth.jsx';
import { useSaved } from '@/saved.jsx';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { FUND_TYPES, closesIn, formatDate, isMoneyType, isOpenFund, kes } from '@/format.js';

export default function FundRow({ fund }) {
  const { user } = useAuth();
  const { ids, toggle } = useSaved();
  const navigate = useNavigate();
  const location = useLocation();
  const saved = ids.has(fund.id);
  const open = isOpenFund(fund);
  const money = isMoneyType(fund.type);
  const spent = fund.budgetTotal - fund.budgetRemaining;
  const spentPct = fund.budgetTotal > 0 ? Math.round((spent / fund.budgetTotal) * 100) : 0;
  // Officers review applications, so the API does not let them file one.
  const canApply = open && user?.role !== 'OFFICER';

  const onSave = () => {
    if (!user) {
      navigate('/login', { state: { from: location.pathname, notice: 'Sign in to save funds to your shortlist.' } });
      return;
    }
    toggle(fund.id);
  };

  return (
    <li className="grid gap-3 border-t py-5 last:border-b sm:grid-cols-[1fr_auto] sm:gap-6">
      <div className="grid content-start gap-2">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
          <h2 className="text-lg font-bold leading-snug">{fund.title}</h2>
          <Badge variant="secondary" className="text-sm">{FUND_TYPES[fund.type]}</Badge>
          {!open && <Badge variant="outline" className="text-sm text-muted-foreground">Closed</Badge>}
        </div>
        <p className="max-w-[62ch] text-muted-foreground">{fund.description}</p>
        <dl className="flex flex-wrap gap-x-7 gap-y-2">
          {money && (
            <div>
              <dt className="text-sm text-muted-foreground">Up to</dt>
              <dd className="font-bold tabular-nums">{kes(fund.maxAward)}</dd>
            </div>
          )}
          <div>
            <dt className="text-sm text-muted-foreground">Closes</dt>
            <dd className="font-bold tabular-nums">
              {formatDate(fund.deadline)} <span className="font-normal text-muted-foreground">({closesIn(fund.deadline)})</span>
            </dd>
          </div>
          {money && (
            <div>
              <dt className="text-sm text-muted-foreground">Budget left</dt>
              <dd className="font-bold tabular-nums">
                {kes(fund.budgetRemaining)} <span className="font-normal text-muted-foreground">of {kes(fund.budgetTotal)}</span>
              </dd>
            </div>
          )}
        </dl>
        {money && (
          <div className="h-1.5 max-w-xs overflow-hidden rounded-full bg-muted" aria-hidden="true">
            <div className="h-full bg-primary" style={{ width: `${spentPct}%` }} />
          </div>
        )}
      </div>
      <div className="flex flex-wrap gap-2 self-start sm:flex-col">
        {canApply && (
          <Button asChild className="min-h-11">
            <Link to={`/funds/${fund.id}/apply`}>
              Apply<span className="sr-only"> for {fund.title}</span>
            </Link>
          </Button>
        )}
        <Button
          type="button"
          variant="outline"
          className="border-input aria-pressed:border-primary aria-pressed:bg-secondary aria-pressed:text-secondary-foreground"
          aria-pressed={saved}
          onClick={onSave}
        >
          <Bookmark aria-hidden="true" fill={saved ? 'currentColor' : 'none'} />
          <span>{saved ? 'Saved' : 'Save'}</span>
          <span className="sr-only"> {fund.title}</span>
        </Button>
      </div>
    </li>
  );
}
