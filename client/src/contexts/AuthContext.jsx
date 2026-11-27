import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api, { setAccessToken, getAccessToken } from '../lib/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout');
    } catch (_) {}
    setAccessToken(null);
    setUser(null);
  }, []);

  // Bootstrap: try to get a new access token using the httpOnly refresh cookie
  useEffect(() => {
    const bootstrap = async () => {
      try {
        const res = await api.post('/auth/refresh');
        const { accessToken, user: u } = res.data?.data || {};
        if (accessToken && u) {
          setAccessToken(accessToken);
          setUser(u);
        }
      } catch (_) {
        // No valid session
      } finally {
        setLoading(false);
      }
    };
    bootstrap();
  }, []);

  // Listen for forced logout event
  useEffect(() => {
    const handler = () => {
      setUser(null);
      setAccessToken(null);
    };
    window.addEventListener('auth:logout', handler);
    return () => window.removeEventListener('auth:logout', handler);
  }, []);

  const login = async (email, password) => {
    const res = await api.post('/auth/login', { email, password });
    const { accessToken: token, user: u } = res.data?.data || {};
    setAccessToken(token);
    setUser(u);
    return u;
  };

  const register = async (data) => {
    const res = await api.post('/auth/register', data);
    const { accessToken: token, user: u } = res.data?.data || {};
    if (token && u) {
      setAccessToken(token);
      setUser(u);
    }
    return res.data;
  };

  const refreshUser = async () => {
    try {
      const res = await api.get('/auth/me');
      const u = res.data?.data?.user;
      if (u) setUser(u);
      return u;
    } catch (_) {}
  };

  return (
    <AuthContext.Provider value={{ user, setUser, loading, login, logout, register, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
