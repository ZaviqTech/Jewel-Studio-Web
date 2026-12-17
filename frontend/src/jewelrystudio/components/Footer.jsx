'use client';
import React, { useState } from 'react';
import { ExternalLink, MessageSquarePlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import FeedbackModal from './FeedbackModal';

export default function Footer() {
  const { user } = useAuth();
  const [feedbackOpen, setFeedbackOpen] = useState(false);

  return (
    <>
      <footer className="bg-white border-t border-emerald-100 mt-auto">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2.5 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <img
              src="/logo-icon.svg"
              alt="ZaviqTech"
              onError={(e) => {
                e.currentTarget.style.display = 'none';
              }}
              className="h-4 w-4 object-contain"
            />
            <span className="font-semibold text-slate-700">Jewelry Studio</span>
            <span>by</span>
            <span className="font-semibold text-emerald-700">ZaviqTech</span>
          </div>

          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setFeedbackOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 font-semibold text-white shadow-xs transition-colors"
            >
              <MessageSquarePlus className="w-3.5 h-3.5 text-white" />
              <span>Feedback</span>
            </button>

            <a
              href="https://www.zaviq.tech"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-semibold text-emerald-700 hover:text-emerald-800 hover:underline transition-colors"
            >
              <span>www.zaviq.tech</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>
      </footer>

      <FeedbackModal
        isOpen={feedbackOpen}
        onClose={() => setFeedbackOpen(false)}
        user={user}
      />
    </>
  );
}
