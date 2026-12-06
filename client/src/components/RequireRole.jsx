import { Link } from 'react-router-dom';
import { useAuth } from '@/auth.jsx';
import { Button } from '@/components/ui/button';

// Used inside RequireAuth, so a user always exists here. The API enforces the
// role as well; this only avoids showing a screen that would answer 403.
export default function RequireRole({ role, children }) {
  const { user } = useAuth();
  if (user.role !== role) {
    return (
      <div className="grid max-w-[52ch] justify-items-start gap-3 py-8">
        <h1 className="text-3xl font-bold tracking-tight">This page is for fund officers</h1>
        <p className="text-muted-foreground">Your account is a learner account, so it cannot review applications.</p>
        <Button asChild className="min-h-11"><Link to="/">Back to funds</Link></Button>
      </div>
    );
  }
  return children;
}
