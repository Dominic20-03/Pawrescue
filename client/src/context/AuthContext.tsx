import React, { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { request } from '../api';
import type { User } from '../types';

interface AuthContextType {
  user: User | null;
  ready: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (payload: any) => Promise<User>;
  quickLogin: (role: string) => Promise<User | undefined>;
  logout: () => void;
}

const C = createContext<AuthContextType>({} as AuthContextType);
export const useAuth = () => useContext(C);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(() => {
    try {
      const stored = localStorage.getItem('paw_user');
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (localStorage.getItem('paw_token')) {
      request<{ user: User }>('/auth/me')
        .then((x) => setUser(x.user))
        .catch(() => {
          localStorage.removeItem('paw_token');
          localStorage.removeItem('paw_user');
          setUser(null);
        })
        .finally(() => setReady(true));
    } else {
      setReady(true);
    }
  }, []);

  async function login(email: string, password: string): Promise<User> {
    const d = await request<{ token: string; user: User }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    });
    localStorage.setItem('paw_token', d.token);
    localStorage.setItem('paw_user', JSON.stringify(d.user));
    setUser(d.user);
    return d.user;
  }

  async function register(payload: any): Promise<User> {
    const d = await request<{ token: string; user: User }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    localStorage.setItem('paw_token', d.token);
    localStorage.setItem('paw_user', JSON.stringify(d.user));
    setUser(d.user);
    return d.user;
  }

  async function quickLogin(role: string): Promise<User | undefined> {
    const credentials: Record<string, { email: string; password: string }> = {
      ADMIN: { email: 'admin@pawrescue.local', password: 'Admin123!' },
      VOLUNTEER: { email: 'volunteer@pawrescue.local', password: 'Volunteer123!' },
      USER: { email: 'user@pawrescue.local', password: 'User123!' }
    };
    const creds = credentials[role.toUpperCase()];
    if (creds) {
      return await login(creds.email, creds.password);
    }
  }

  function logout() {
    localStorage.removeItem('paw_token');
    localStorage.removeItem('paw_user');
    setUser(null);
  }

  return (
    <C.Provider value={{ user, ready, login, register, quickLogin, logout }}>
      {children}
    </C.Provider>
  );
}
