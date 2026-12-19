'use client';
import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';

const AUTH_URL = (process.env.NEXT_PUBLIC_AUTH_URL || 'http://localhost:3001').replace(/\/+$/, '');
const AUTH_API_URL = (process.env.NEXT_PUBLIC_AUTH_API_URL || 'http://localhost:4000').replace(/\/+$/, '');
const STOCK_API_URL = (process.env.NEXT_PUBLIC_STOCK_API_URL || 'https://stock-api.zaviq.tech/api').replace(/\/+$/, '');
const TOKEN_STORAGE_KEY = 'zaviq_auth_token';
const STAFF_SESSION_KEY = 'studio_staff_session';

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
      const staffRaw = localStorage.getItem(STAFF_SESSION_KEY);
      if (staffRaw) {
        try {
          const parsed = JSON.parse(staffRaw);
          if (parsed?.token && parsed?.user) {
            setToken(parsed.token);
            setUser(parsed.user);
            setAccess({ studio: true });
            setLoading(false);
            return;
          }
        } catch {}
      }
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

  const staffLogin = useCallback(async ({ storeKey, email, password }) => {
    const cleanKey = String(storeKey || '').trim().toUpperCase();
    const cleanEmail = String(email || '').trim().toLowerCase();
    const cleanPass = String(password || '').trim();
    if (!cleanKey || !cleanEmail || !cleanPass) {
      return { success: false, error: 'Please enter Store ID, email, and password.' };
    }

    const res = await fetch(`${STOCK_API_URL}/admin_panel/auth/login/`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-App-Version': '1.0.0',
      },
      body: JSON.stringify({
        store_key: cleanKey,
        email: cleanEmail,
        password: cleanPass,
      }),
    });
    const json = await res.json().catch(() => ({}));
    const payload = json.data !== undefined ? json.data : json;
    const staffUser = payload.user || json.user;
    const staffToken = payload.token || json.token;

    if (res.ok && (json.success || payload.success) && staffUser && staffToken) {
      localStorage.setItem(STAFF_SESSION_KEY, JSON.stringify({ user: staffUser, token: staffToken, store: payload.store || json.store }));
      setToken(staffToken);
      setUser(staffUser);
      setAccess({ studio: true });
      return { success: true };
    }
    return { success: false, error: payload.error || json.error || 'Invalid Store ID, email, or password.' };
  }, []);

  const signOut = useCallback(async () => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      localStorage.removeItem(STAFF_SESSION_KEY);
    }
    setUser(null);
    setAccess(null);
    setToken(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, access, token, loading, signOut, redirectToAuth, staffLogin }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
