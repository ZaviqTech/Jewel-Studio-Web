'use client';
import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';

const AUTH_URL = (process.env.NEXT_PUBLIC_AUTH_URL || 'http://localhost:3001').replace(/\/+$/, '');
const AUTH_API_URL = (process.env.NEXT_PUBLIC_AUTH_API_URL || 'http://localhost:4000').replace(/\/+$/, '');
const TOKEN_STORAGE_KEY = 'zaviq_auth_token';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [access, setAccess] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (typeof window === 'undefined') {
      setLoading(false);
      return;
    }

    const params = new URLSearchParams(window.location.search);
    const urlToken = params.get('token');
    if (urlToken) {
      localStorage.setItem(TOKEN_STORAGE_KEY, urlToken);
      params.delete('token');
      const nextSearch = params.toString();
      const cleanUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ''}${window.location.hash}`;
      window.history.replaceState({}, '', cleanUrl);
    }

    const activeToken = urlToken || localStorage.getItem(TOKEN_STORAGE_KEY);
    if (!activeToken) {
      setLoading(false);
      return;
    }

    fetch(`${AUTH_API_URL}/api/auth/me`, {
      headers: { Authorization: `Bearer ${activeToken}` },
    })
      .then(async (resp) => {
        if (!resp.ok) {
          localStorage.removeItem(TOKEN_STORAGE_KEY);
          setUser(null);
          setAccess(null);
          setToken(null);
          return;
        }
        const data = await resp.json();
        setToken(activeToken);
        setUser(data.user || null);
        setAccess(data.access || null);
      })
      .catch(() => {
        setUser(null);
        setAccess(null);
        setToken(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const redirectToAuth = useCallback((mode = 'login') => {
    if (typeof window === 'undefined') return;
    const returnTo = `${window.location.origin}${window.location.pathname}`;
    const path = mode === 'register' ? '/register' : '/login';
    window.location.href = `${AUTH_URL}${path}?redirect=${encodeURIComponent(returnTo)}`;
  }, []);

  const signOut = useCallback(async () => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
    setUser(null);
    setAccess(null);
    setToken(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, access, token, loading, signOut, redirectToAuth }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
