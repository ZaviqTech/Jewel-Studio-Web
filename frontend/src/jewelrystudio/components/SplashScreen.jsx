'use client';
import React from 'react';
import { Gem } from 'lucide-react';

export default function SplashScreen({ fading }) {
  return (
    <div
      className={`fixed inset-0 z-50 bg-gradient-to-br from-emerald-50 via-white to-slate-50 flex flex-col items-center justify-center p-6 transition-opacity duration-500 ${
        fading ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <div className="flex flex-col items-center text-center space-y-5 max-w-xs w-full">
        {/* Jewelry Studio Badge + ZaviqTech Logo */}
        <div className="w-16 h-16 rounded-2xl bg-emerald-700 text-white flex items-center justify-center shadow-md">
          <Gem className="w-8 h-8" />
        </div>

        <div className="space-y-1.5">
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Jewelry Studio
          </h1>
          <div className="flex items-center justify-center gap-2 text-xs font-semibold text-emerald-700">
            <span>by</span>
            <img
              src="/logo.svg"
              alt="ZaviqTech"
              onError={(e) => {
                e.currentTarget.src = '/logo.png';
              }}
              className="h-5 w-auto object-contain"
            />
          </div>
        </div>

        {/* 3-second progress bar */}
        <div className="w-48 h-1.5 bg-emerald-100 rounded-full overflow-hidden">
          <div className="h-full bg-emerald-700 rounded-full animate-splash-progress" />
        </div>
      </div>
    </div>
  );
}

