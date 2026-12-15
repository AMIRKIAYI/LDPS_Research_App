import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { mockApi } from '../api/mock';
import type { User } from '../types';

interface AuthState {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
}

const Ctx = createContext<AuthState | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const raw = localStorage.getItem('ldps_user');
    if (raw) setUser(JSON.parse(raw));
    setLoading(false);
  }, []);

  async function login(email: string, password: string) {
    const { token, user } = await mockApi.login(email, password);
    localStorage.setItem('ldps_token', token);
    localStorage.setItem('ldps_user', JSON.stringify(user));
    setUser(user);
  }

  function logout() {
    localStorage.removeItem('ldps_token');
    localStorage.removeItem('ldps_user');
    setUser(null);
  }

  return <Ctx.Provider value={{ user, loading, login, logout }}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useAuth must be used inside AuthProvider');
  return v;
}