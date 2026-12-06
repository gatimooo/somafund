import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/auth.jsx';
import { Notice } from '@/components/Status.jsx';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export default function AuthPage({ mode }) {
  const isRegister = mode === 'register';
  const { user, login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from ?? (user?.role === 'OFFICER' ? '/review' : '/');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);

  if (user) return <Navigate to={from} replace />;

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setPending(true);
    try {
      const signedIn = isRegister
        ? await register(form.name.trim(), form.email.trim(), form.password)
        : await login(form.email.trim(), form.password);
      navigate(location.state?.from ?? (signedIn.role === 'OFFICER' ? '/review' : '/'), { replace: true });
    } catch (err) {
      setError(err.message);
      setPending(false);
    }
  };

  return (
    <div className="mx-auto grid max-w-sm gap-4">
      <h1 className="text-3xl font-bold tracking-tight">{isRegister ? 'Create your account' : 'Sign in'}</h1>
      {location.state?.notice && <Notice>{location.state.notice}</Notice>}
      <form onSubmit={submit} className="mt-2 grid gap-4">
        {isRegister && (
          <div className="grid gap-1.5">
            <Label htmlFor="name" className="text-base font-bold">Full name</Label>
            <Input id="name" className="text-base" autoComplete="name" required maxLength={100} value={form.name} onChange={set('name')} />
          </div>
        )}
        <div className="grid gap-1.5">
          <Label htmlFor="email" className="text-base font-bold">Email</Label>
          <Input id="email" type="email" className="text-base" autoComplete="email" required maxLength={254} value={form.email} onChange={set('email')} />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="password" className="text-base font-bold">Password</Label>
          <Input
            id="password"
            type="password"
            className="text-base"
            autoComplete={isRegister ? 'new-password' : 'current-password'}
            required
            minLength={isRegister ? 8 : undefined}
            maxLength={72}
            aria-describedby={isRegister ? 'pw-hint' : undefined}
            value={form.password}
            onChange={set('password')}
          />
          {isRegister && <p id="pw-hint" className="text-sm text-muted-foreground">At least 8 characters.</p>}
        </div>
        {error && (
          <Alert variant="destructive" className="border-destructive/40 bg-red-50">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        <Button className="w-full text-base" size="lg" type="submit" disabled={pending}>
          {pending ? (isRegister ? 'Creating account…' : 'Signing in…') : isRegister ? 'Create account' : 'Sign in'}
        </Button>
      </form>
      <p className="text-muted-foreground">
        {isRegister ? 'Already have an account?' : 'New to SomaFund?'}{' '}
        <Link className="font-bold text-primary underline underline-offset-4" to={isRegister ? '/login' : '/register'} state={location.state}>
          {isRegister ? 'Sign in' : 'Create an account'}
        </Link>
      </p>
    </div>
  );
}
