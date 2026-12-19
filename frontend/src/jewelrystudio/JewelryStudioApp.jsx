'use client';
import React, { useState, useEffect } from 'react';
import { Lock, ShieldCheck, KeyRound, ArrowRight, Loader2 } from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';
import SplashScreen from './components/SplashScreen';
import DashboardPage from './pages/DashboardPage';
import GeneratePage from './pages/GeneratePage';
import LibraryPage from './pages/LibraryPage';
import { useStudioStore } from './store/useStudioStore';

function StudioShell() {
  const { user, access, loading, redirectToAuth, staffLogin } = useAuth();
  const [activePage, setActivePage] = useState('generate');
  const [loginTab, setLoginTab] = useState('owner');
  const [storeKey, setStoreKey] = useState('');
  const [staffEmail, setStaffEmail] = useState('');
  const [staffPassword, setStaffPassword] = useState('');
  const [staffLoading, setStaffLoading] = useState(false);
  const [loginError, setLoginError] = useState('');

  const [showSplash, setShowSplash] = useState(true);
  const [splashFading, setSplashFading] = useState(false);

  useEffect(() => {
    if (!loading && !user) {
      useStudioStore.getState().reset();
    }
  }, [loading, user]);

  useEffect(() => {
    const fadeTimer = setTimeout(() => setSplashFading(true), 2600);
    const hideTimer = setTimeout(() => setShowSplash(false), 3000);
    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(hideTimer);
    };
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center text-xs font-medium text-slate-500">
        {showSplash ? <SplashScreen fading={splashFading} /> : 'Loading Jewel Studio...'}
      </div>
    );
  }

  if (!user) {
    const handleStaffSubmit = async (e) => {
      e.preventDefault();
      setStaffLoading(true);
      setLoginError('');
      try {
        const res = await staffLogin({ storeKey, email: staffEmail, password: staffPassword });
        if (!res.success) {
          setLoginError(res.error || 'Invalid Store ID, email, or password.');
        }
      } catch {
        setLoginError('Unable to reach staff auth server.');
      } finally {
        setStaffLoading(false);
      }
    };

    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center px-4">
        <div className="w-full max-w-sm bg-white border border-slate-200 rounded-2xl shadow-xl p-6 space-y-4">
          <div className="text-center space-y-1">
            <h1 className="text-lg font-bold text-slate-900">Sign In to Jewel Studio</h1>
            <p className="text-xs text-slate-500">Choose Owner Login (ZavIQ Auth) or Staff Login.</p>
          </div>

          <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-xl">
            <button
              type="button"
              onClick={() => {
                setLoginTab('owner');
                setLoginError('');
              }}
              className={`py-2 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                loginTab === 'owner' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Owner Login
            </button>
            <button
              type="button"
              onClick={() => {
                setLoginTab('staff');
                setLoginError('');
              }}
              className={`py-2 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                loginTab === 'staff' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Staff Login
            </button>
          </div>

          {loginError && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800">
              {loginError}
            </div>
          )}

          {loginTab === 'owner' ? (
            <div className="space-y-3 pt-1">
              <p className="text-xs text-slate-500 text-center">
                Sign in with your ZavIQ Owner account to access Jewel Studio.
              </p>
              <button
                type="button"
                onClick={() => redirectToAuth('login')}
                className="w-full py-2.5 px-4 bg-[#2563eb] hover:bg-[#1d4ed8] text-white font-bold text-xs rounded-xl shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>Sign in with ZavIQ Auth</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <form onSubmit={handleStaffSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Store ID</label>
                <div className="relative">
                  <KeyRound className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    required
                    type="text"
                    placeholder="ZAV-XXXXXX"
                    value={storeKey}
                    onChange={(e) => setStoreKey(e.target.value.toUpperCase())}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl pl-8 pr-3 py-2 text-xs font-mono font-semibold text-slate-900 focus:bg-white focus:border-emerald-600 outline-none uppercase"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Staff Email</label>
                <input
                  required
                  type="email"
                  autoComplete="email"
                  placeholder="staff@store.com"
                  value={staffEmail}
                  onChange={(e) => setStaffEmail(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-medium text-slate-900 focus:bg-white focus:border-emerald-600 outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Password</label>
                <input
                  required
                  type="password"
                  autoComplete="current-password"
                  value={staffPassword}
                  onChange={(e) => setStaffPassword(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-medium text-slate-900 focus:bg-white focus:border-emerald-600 outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={staffLoading}
                className="w-full py-2.5 px-4 bg-slate-900 hover:bg-black text-white font-bold text-xs rounded-xl shadow-md transition-all disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
              >
                {staffLoading ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Signing in...</span>
                  </>
                ) : (
                  <span>Sign In as Staff</span>
                )}
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  if (access && !access.studio) {
    const authUrl = (process.env.NEXT_PUBLIC_AUTH_URL || 'http://localhost:3001').replace(/\/+$/, '');
    return (
      <div className="min-h-screen flex flex-col bg-slate-50">
        <div className="flex-1 flex items-center justify-center px-4 py-12">
          <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl shadow-sm p-6 sm:p-8 space-y-5 text-center">
            <div className="w-12 h-12 rounded-xl bg-zinc-100 border border-zinc-200 flex items-center justify-center mx-auto text-zinc-800">
              <Lock className="w-6 h-6" />
            </div>
            <div className="space-y-1.5">
              <h1 className="text-xl font-bold text-slate-900">Jewel Studio Locked</h1>
              <p className="text-xs text-slate-600">
                Your account does not have active access to Jewel Studio yet. Contact ZavIQ to enable it.
              </p>
            </div>
            <div className="space-y-2.5">
              <a
                href={authUrl}
                className="w-full py-2.5 px-4 rounded-xl bg-zinc-950 hover:bg-[#2563eb] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
              >
                <span>Go to ZavIQ Products</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {showSplash && <SplashScreen fading={splashFading} />}
      <Navbar activePage={activePage} onNavigate={setActivePage} />

      <main className="flex-1 max-w-6xl w-full mx-auto px-3 sm:px-6 py-4 sm:py-6">
        {activePage === 'dashboard' && (
          <DashboardPage onNavigate={setActivePage} />
        )}
        {activePage === 'generate' && <GeneratePage />}
        {activePage === 'library' && (
          <LibraryPage onNavigate={setActivePage} />
        )}
      </main>
    </div>
  );
}

export default function JewelryStudioApp() {
  return (
    <AuthProvider>
      <StudioShell />
    </AuthProvider>
  );
}
