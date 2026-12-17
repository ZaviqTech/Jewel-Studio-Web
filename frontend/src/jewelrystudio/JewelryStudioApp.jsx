'use client';
import React, { useState, useEffect } from 'react';
import { Lock } from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import SplashScreen from './components/SplashScreen';
import DashboardPage from './pages/DashboardPage';
import GeneratePage from './pages/GeneratePage';
import LibraryPage from './pages/LibraryPage';
import { useStudioStore } from './store/useStudioStore';

function StudioShell() {
  const { user, access, loading, redirectToAuth, signOut } = useAuth();
  const [activePage, setActivePage] = useState('generate');

  const [showSplash, setShowSplash] = useState(true);
  const [splashFading, setSplashFading] = useState(false);

  useEffect(() => {
    if (!loading && !user) {
      useStudioStore.getState().reset();
      redirectToAuth('login');
    }
  }, [loading, user, redirectToAuth]);

  useEffect(() => {
    const fadeTimer = setTimeout(() => setSplashFading(true), 2600);
    const hideTimer = setTimeout(() => setShowSplash(false), 3000);
    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(hideTimer);
    };
  }, []);

  if (loading || !user) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center text-xs font-medium text-slate-500">
        {showSplash ? <SplashScreen fading={splashFading} /> : 'Redirecting to ZavIQ Auth...'}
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
                <span>Back to ZavIQ Products</span>
              </a>
              <button
                type="button"
                onClick={signOut}
                className="w-full py-2 px-4 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors"
              >
                Sign out
              </button>
            </div>
          </div>
        </div>
        <Footer />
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

      <Footer />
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
