import { useEffect, useState } from 'react';
import api from '../services/api';
import { AuthContext } from './authContextValue';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('alif_kg_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem('alif_kg_token')));

  useEffect(() => {
    const token = localStorage.getItem('alif_kg_token');
    if (!token) return;

    let ignore = false;
    api
      .get('/auth/me')
      .then((res) => {
        if (ignore) return;
        setUser(res.data.user);
        setProfile(res.data.profile);
        localStorage.setItem('alif_kg_user', JSON.stringify(res.data.user));
      })
      .catch(() => {
        if (ignore) return;
        localStorage.removeItem('alif_kg_token');
        localStorage.removeItem('alif_kg_user');
        setUser(null);
        setProfile(null);
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, []);

  async function login(identifier, password) {
    const res = await api.post('/auth/login', { identifier, password });
    localStorage.setItem('alif_kg_token', res.data.token);
    localStorage.setItem('alif_kg_user', JSON.stringify(res.data.user));
    setUser(res.data.user);
    setProfile(res.data.profile);
    return res.data;
  }

  async function logout() {
    try {
      await api.post('/auth/logout');
    } catch {
      // ignore
    }
    localStorage.removeItem('alif_kg_token');
    localStorage.removeItem('alif_kg_user');
    setUser(null);
    setProfile(null);
  }

  function updateUserLocal(updated) {
    setUser(updated);
    localStorage.setItem('alif_kg_user', JSON.stringify(updated));
  }

  return (
    <AuthContext.Provider value={{ user, profile, loading, login, logout, updateUserLocal }}>
      {children}
    </AuthContext.Provider>
  );
}
