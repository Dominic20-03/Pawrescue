import { createContext, useContext, useEffect, useState } from 'react';
import { request } from '../api';

const C = createContext(null);
export const useAuth = () => useContext(C);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('paw_user'));
    } catch {
      return null;
    }
  });
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (localStorage.getItem('paw_token')) {
      request('/auth/me')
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

  async function login(email, password) {
    const d = await request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    });
    localStorage.setItem('paw_token', d.token);
    localStorage.setItem('paw_user', JSON.stringify(d.user));
    setUser(d.user);
    return d.user;
  }

  async function register(payload) {
    const d = await request('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    localStorage.setItem('paw_token', d.token);
    localStorage.setItem('paw_user', JSON.stringify(d.user));
    setUser(d.user);
    return d.user;
  }

  async function quickLogin(role) {
    const credentials = {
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
