'use client';
import React, { useEffect, useState } from 'react';
import { Image as ImageIcon, ExternalLink, AlertCircle, RefreshCw } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useStudioStore } from '../store/useStudioStore';
import ImagePreviewModal from '../components/ImagePreviewModal';

const TRIAL_LIMIT = 10;

export default function DashboardPage({ onNavigate }) {
  const { user } = useAuth();
  const items = useStudioStore((s) => s.items);
  const usage = useStudioStore((s) => s.usage);
  const loaded = useStudioStore((s) => s.loaded);
  const storeLoading = useStudioStore((s) => s.loading);
  const fetchStudioData = useStudioStore((s) => s.fetchStudioData);
  const [selectedItem, setSelectedItem] = useState(null);

  useEffect(() => {
    fetchStudioData(user?.id);
  }, [user?.id, fetchStudioData]);

  const loading = !loaded && storeLoading;
  const recentItems = items.slice(0, 4);
  const used = usage.total_images ?? 0;
  const remaining = Math.max(0, TRIAL_LIMIT - used);

  return (
    <div className="space-y-6">
      {/* Stats Grid (or Trial Expired Notice) */}
      {loading ? (
        <div className="grid grid-cols-2 gap-3 sm:gap-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-sm space-y-2">
            <div className="h-3 w-20 sm:w-24 bg-slate-200 rounded animate-pulse" />
            <div className="h-7 w-14 sm:w-16 bg-slate-200 rounded animate-pulse" />
          </div>
          <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-sm space-y-2">
            <div className="h-3 w-20 sm:w-24 bg-slate-200 rounded animate-pulse" />
            <div className="h-7 w-10 sm:w-12 bg-slate-200 rounded animate-pulse" />
          </div>
        </div>
      ) : remaining === 0 ? (
        <div className="bg-amber-50/80 border border-amber-200 rounded-2xl p-5 sm:p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
              <AlertCircle className="w-5 h-5" />
            </div>
            <div className="space-y-0.5">
              <h2 className="text-base font-bold text-slate-900">
                Trial Expired — Quota Over
              </h2>
              <p className="text-xs sm:text-sm text-slate-700">
                Your free trial quota is complete. Contact us for more generations.
              </p>
            </div>
          </div>

          <a
            href="https://www.zaviq.tech/inquiry"
            target="_blank"
            rel="noopener noreferrer"
            className="px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 shadow-sm shrink-0 transition-colors"
          >
            <span>Contact us for more</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:gap-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-sm space-y-1">
            <span className="text-[11px] sm:text-xs font-medium text-slate-500">Images Created</span>
            <div className="text-xl sm:text-2xl font-bold text-slate-900">
              {`${used} / ${TRIAL_LIMIT}`}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-sm space-y-1">
            <span className="text-[11px] sm:text-xs font-medium text-slate-500">Trial Remaining</span>
            <div className="text-xl sm:text-2xl font-bold text-emerald-700">
              {remaining}
            </div>
          </div>
        </div>
      )}

      {/* Recent Creations */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <span>Recent Library</span>
            {loading && <RefreshCw className="w-3.5 h-3.5 animate-spin text-emerald-700" />}
          </h2>
          {items.length > 0 && (
            <button
              onClick={() => onNavigate('library')}
              className="text-xs font-semibold text-emerald-700 hover:underline"
            >
              View All
            </button>
          )}
        </div>

        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[0, 1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="aspect-square rounded-xl border border-slate-200 bg-slate-100 relative overflow-hidden"
              >
                <div className="absolute inset-0 -translate-x-full animate-gpt-shimmer bg-gradient-to-r from-transparent via-white/70 to-transparent" />
              </div>
            ))}
          </div>
        ) : recentItems.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {recentItems.map((item) => (
              <div
                key={item.id}
                onClick={() => setSelectedItem(item)}
                className="aspect-square rounded-xl border border-slate-200 bg-transparency-grid overflow-hidden p-2 flex items-center justify-center cursor-zoom-in hover:border-emerald-300 transition-colors"
              >
                <img
                  src={item.image_url}
                  alt="Saved Jewelry"
                  className="max-h-full max-w-full object-contain"
                />
              </div>
            ))}
          </div>
        ) : (
          <div className="py-8 text-center space-y-2 text-slate-400">
            <ImageIcon className="w-7 h-7 mx-auto text-slate-300" />
            <p className="text-xs">No saved images yet.</p>
          </div>
        )}
      </div>

      {selectedItem && (
        <ImagePreviewModal
          item={selectedItem}
          onClose={() => setSelectedItem(null)}
        />
      )}
    </div>
  );
}

