import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/auth.jsx';
import { Loading } from '@/components/Status.jsx';

export default function RequireAuth({ children }) {
  const { user, ready } = useAuth();
  const location = useLocation();
  if (!ready) return <Loading label="Checking your session" />;
  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname, notice: 'Sign in to continue.' }} />;
  }
  return children;
}
