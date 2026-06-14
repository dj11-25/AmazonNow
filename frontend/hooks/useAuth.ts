'use client';

import { useState, useEffect, useCallback } from 'react';
import { authApi } from '@/lib/api';

interface User {
  _id: string;
  name: string;
  email: string;
  persona: string;
  familySize: number;
  budgetPreference: string;
}

export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const stored = typeof window !== 'undefined' ? localStorage.getItem('ic_user') : null;
    if (stored) {
      try {
        setUser(JSON.parse(stored));
      } catch {
        // ignore
      }
    }
    setLoading(false);
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    setError(null);
    try {
      const res = await authApi.login(email, password);
      const { token, user: u } = res.data;
      localStorage.setItem('ic_token', token);
      localStorage.setItem('ic_user', JSON.stringify(u));
      setUser(u);
      return { success: true };
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error || 'Login failed';
      setError(msg);
      return { success: false, error: msg };
    }
  }, []);

  const demoLogin = useCallback(async () => {
    setError(null);
    try {
      const res = await authApi.demoLogin();
      const { token, user: u } = res.data;
      localStorage.setItem('ic_token', token);
      localStorage.setItem('ic_user', JSON.stringify(u));
      setUser(u);
      return { success: true };
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error || 'Demo login failed';
      setError(msg);
      return { success: false, error: msg };
    }
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('ic_token');
    localStorage.removeItem('ic_user');
    setUser(null);
  }, []);

  const register = useCallback(async (data: Record<string, unknown>) => {
    setError(null);
    try {
      const res = await authApi.register(data);
      const { token, user: u } = res.data;
      localStorage.setItem('ic_token', token);
      localStorage.setItem('ic_user', JSON.stringify(u));
      setUser(u);
      return { success: true };
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error || 'Registration failed';
      setError(msg);
      return { success: false, error: msg };
    }
  }, []);

  return { user, loading, error, login, demoLogin, logout, register };
}
