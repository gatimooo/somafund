import { SIGNED_OUT } from '@/api.js';
import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { api, tokenStore } from './api.js';

const AuthContext = createContext(null);

// /auth/login returns `id` while /auth/me returns `userId`; one shape for the app.
const normalise = (u) => ({ id: u.id ?? u.userId, email: u.email, name: u.name, role: u.role });

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(() => !tokenStore.get());

  useEffect(() => {
    if (!tokenStore.get()) return;
    api('/auth/me')
      .then((u) => setUser(normalise(u)))
      .catch(() => tokenStore.clear())
      .finally(() => setReady(true));
  }, []);

  useEffect(() => {
    const onSignedOut = () => setUser(null);
    window.addEventListener(SIGNED_OUT, onSignedOut);
    return () => window.removeEventListener(SIGNED_OUT, onSignedOut);
  }, []);

  const value = useMemo(() => {
    const finish = (res) => {
      tokenStore.set(res.access_token);
      const u = normalise(res.user);
      setUser(u);
      return u;
    };
    const login = async (email, password) => finish(await api('/auth/login', { method: 'POST', body: { email, password } }));
    return {
      user,
      ready,
      login,
      register: async (name, email, password) => {
        await api('/auth/register', { method: 'POST', body: { name, email, password } });
        return login(email, password);
      },
      logout: () => {
        tokenStore.clear();
        setUser(null);
      },
    };
  }, [user, ready]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
