import { Link, NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '@/auth.jsx';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

const navClass = ({ isActive }) =>
  cn(
    'inline-flex min-h-11 items-center border-b-[3px] px-3 font-bold',
    isActive ? 'border-primary text-primary' : 'border-transparent text-foreground',
  );

export default function Layout() {
  const { user, logout } = useAuth();
  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded-md focus:bg-card focus:px-3 focus:py-2"
      >
        Skip to content
      </a>
      <header className="border-b bg-card">
        <div className="mx-auto flex w-full max-w-4xl flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-2">
          <Link to="/" className="inline-flex min-h-11 items-center text-xl font-bold text-primary">
            SomaFund
          </Link>
          <nav aria-label="Main" className="order-3 flex w-full gap-1 sm:order-none sm:ml-6 sm:mr-auto sm:w-auto">
            <NavLink to="/" end className={navClass}>Funds</NavLink>
            {user?.role !== 'OFFICER' && <NavLink to="/saved" className={navClass}>Saved</NavLink>}
            {user?.role === 'APPLICANT' && <NavLink to="/applications" className={navClass}>Applications</NavLink>}
            {user && <NavLink to="/bookings" className={navClass}>Bookings</NavLink>}
            {user?.role === 'OFFICER' && <NavLink to="/review" className={navClass}>Review</NavLink>}
          </nav>
          <div className="flex items-center gap-2">
            {user ? (
              <>
                <span className="max-w-[12ch] truncate text-muted-foreground">{user.name}</span>
                <Button variant="outline" className="border-input" onClick={logout}>Sign out</Button>
              </>
            ) : (
              <Button asChild variant="outline" className="border-input">
                <Link to="/login">Sign in</Link>
              </Button>
            )}
          </div>
        </div>
      </header>
      <main id="main" className="mx-auto w-full max-w-4xl flex-1 px-4 pb-12 pt-8">
        <Outlet />
      </main>
      <footer className="mx-auto w-full max-w-4xl border-t px-4 py-6 text-sm text-muted-foreground">
        <p>SomaFund supports SDG 4 (quality education) and SDG 10 (reduced inequalities).</p>
      </footer>
    </div>
  );
}
