import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';

export default function NotFound() {
  return (
    <div className="grid max-w-[52ch] justify-items-start gap-3 py-8">
      <h1 className="text-3xl font-bold tracking-tight">Page not found</h1>
      <p className="text-muted-foreground">That page does not exist, or it moved.</p>
      <Button asChild className="min-h-11">
        <Link to="/">Back to funds</Link>
      </Button>
    </div>
  );
}
