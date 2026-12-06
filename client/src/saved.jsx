import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api } from './api.js';
import { useAuth } from './auth.jsx';

const SavedContext = createContext(null);

export function SavedProvider({ children }) {
  const { user } = useAuth();
  const [ids, setIds] = useState(() => new Set());
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user) {
      setIds(new Set());
      return;
    }
    let live = true;
    api('/saved')
      .then((list) => live && setIds(new Set(list.map((f) => f.id))))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [user]);

  // Optimistic: the button flips at once and flips back if the server says no.
  const toggle = useCallback(
    async (fundId) => {
      const wasSaved = ids.has(fundId);
      const apply = (on) =>
        setIds((prev) => {
          const next = new Set(prev);
          if (on) next.add(fundId);
          else next.delete(fundId);
          return next;
        });
      apply(!wasSaved);
      try {
        await api(`/saved/${fundId}`, { method: wasSaved ? 'DELETE' : 'PUT' });
        setError('');
      } catch (e) {
        apply(wasSaved);
        setError(e.message);
      }
    },
    [ids],
  );

  const value = useMemo(() => ({ ids, toggle, error }), [ids, toggle, error]);
  return <SavedContext.Provider value={value}>{children}</SavedContext.Provider>;
}

export const useSaved = () => useContext(SavedContext);
