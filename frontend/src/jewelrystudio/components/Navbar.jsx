'use client';
import React from 'react';
import { Gem, LayoutDashboard, Sparkles, Images, LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'generate', label: 'Generate', icon: Sparkles },
  { id: 'library', label: 'Library', icon: Images },
];

export default function Navbar({ activePage, onNavigate }) {
  const { user, signOut } = useAuth();
  const displayName = user?.user_metadata?.full_name || user?.email || 'Account';

  return (
    <header className="bg-white border-b border-emerald-100 sticky top-0 z-20">
      <div className="max-w-6xl mx-auto px-3 sm:px-6 h-14 flex items-center justify-between gap-2 sm:gap-4">
        {/* Brand */}
        <button
          onClick={() => onNavigate('dashboard')}
          className="flex items-center gap-2 text-slate-900 font-bold text-sm tracking-tight shrink-0"
        >
          <div className="w-8 h-8 rounded-lg bg-emerald-700 text-white flex items-center justify-center shadow-sm">
            <Gem className="w-4 h-4" />
          </div>
          <span className="hidden sm:inline">Jewelry Studio</span>
        </button>

        {/* Navigation Tabs */}
        <nav className="flex items-center bg-slate-100 p-1 rounded-xl gap-0.5 sm:gap-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onNavigate(item.id)}
                className={`px-2.5 sm:px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold flex items-center gap-1 sm:gap-1.5 transition-all ${
                  isActive
                    ? 'bg-white text-emerald-800 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-emerald-700' : ''}`} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* User & Sign Out */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <span className="hidden md:inline text-xs font-medium text-slate-600 truncate max-w-[160px]">
            {displayName}
          </span>
          <button
            onClick={signOut}
            className="text-xs font-semibold text-slate-600 hover:text-red-600 flex items-center gap-1 px-2 sm:px-2.5 py-1.5 rounded-lg hover:bg-red-50 transition-colors"
            title="Sign Out"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Sign Out</span>
          </button>
        </div>
      </div>
    </header>
  );
}

