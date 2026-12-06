import { useEffect, useState } from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';

// Shown while data loads. On the free hosting tier the first request can take a minute.
export function Loading({ label = 'Loading' }) {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setSlow(true), 4000);
    return () => clearTimeout(t);
  }, []);
  return (
    <div role="status" aria-live="polite">
      <span className="sr-only">{label}</span>
      <ul aria-hidden="true">
        {[0, 1, 2].map((i) => (
          <li key={i} className="grid gap-2 border-t py-5 last:border-b">
            <Skeleton className="h-4 w-2/5 bg-muted motion-reduce:animate-none" />
            <Skeleton className="h-4 w-11/12 bg-muted motion-reduce:animate-none" />
            <Skeleton className="h-4 w-3/5 bg-muted motion-reduce:animate-none" />
          </li>
        ))}
      </ul>
      {slow && <Notice>The server is waking up. On the free plan this can take up to a minute, and then it is fast again.</Notice>}
    </div>
  );
}

export function Notice({ children }) {
  return (
    <Alert role="status" className="my-4 border-primary/30 bg-secondary text-secondary-foreground">
      <AlertDescription className="text-secondary-foreground">{children}</AlertDescription>
    </Alert>
  );
}

export function ErrorState({ message, onRetry }) {
  return (
    <Alert variant="destructive" className="my-4 border-destructive/40 bg-red-50">
      <AlertDescription className="flex flex-wrap items-center justify-between gap-3 justify-items-stretch">
        <span>{message}</span>
        {onRetry && (
          <Button type="button" variant="outline" className="border-input bg-card text-foreground" onClick={onRetry}>
            Try again
          </Button>
        )}
      </AlertDescription>
    </Alert>
  );
}
