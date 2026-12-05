import { createContext, useContext, useEffect, useState } from 'react';
import api from '../api/axios';
import {
  clearUserScopedCache,
  prefetchAdminBundle,
  prefetchDashboardBundle,
  prefetchHomeProperties,
} from '../utils/dataCache';

const AuthContext = createContext(null);

const readStoredUser = () => {
  try {
    const saved = localStorage.getItem('marketplace_user');
    return saved ? JSON.parse(saved) : null;
  } catch {
    return null;
  }
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(readStoredUser);
  const [loading, setLoading] = useState(() => {
    const token = localStorage.getItem('marketplace_token');
    return Boolean(token && !readStoredUser());
  });

  const warmSessionCaches = (userData) => {
    const tasks = [prefetchHomeProperties(api)];
    if (userData?._id) {
      tasks.push(prefetchDashboardBundle(api, userData));
      tasks.push(prefetchAdminBundle(api, userData));
    }
    return Promise.allSettled(tasks);
  };

  const persistSession = async (token, userData, { awaitWarmup = false } = {}) => {
    clearUserScopedCache();
    localStorage.setItem('marketplace_token', token);
    localStorage.setItem('marketplace_user', JSON.stringify(userData));
    const warmupPromise = warmSessionCaches(userData);
    if (awaitWarmup) {
      await warmupPromise;
    }
    setUser(userData);
  };

  const updateUserSession = (userData) => {
    localStorage.setItem('marketplace_user', JSON.stringify(userData));
    setUser(userData);
  };

  const logout = () => {
    clearUserScopedCache();
    localStorage.removeItem('marketplace_token');
    localStorage.removeItem('marketplace_user');
    setUser(null);
  };

  const refreshUser = async () => {
    const token = localStorage.getItem('marketplace_token');
    if (!token) {
      setLoading(false);
      return null;
    }
    try {
      const { data } = await api.get('/auth/me');
      localStorage.setItem('marketplace_user', JSON.stringify(data.user));
      setUser(data.user);
      return data.user;
    } catch (error) {
      const isAuthInvalid =
        error?.response?.status === 401 ||
        (error?.response?.status === 403 &&
          ['ACCOUNT_BLOCKED', 'ACCOUNT_SUSPENDED'].includes(error?.response?.data?.code));
      if (isAuthInvalid) {
        logout();
      }
      return null;
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    warmSessionCaches(user);
    refreshUser();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const login = async (identifier, password) => {
    const { data } = await api.post('/auth/login', { identifier, password });
    await persistSession(data.token, data.user, { awaitWarmup: true });
    return data;
  };

  const register = async (payload) => {
    const { data } = await api.post('/auth/register', payload);
    await persistSession(data.token, data.user, { awaitWarmup: true });
    return data;
  };

  return (
    <AuthContext.Provider
      value={{ user, loading, login, register, logout, refreshUser, updateUserSession }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
};
