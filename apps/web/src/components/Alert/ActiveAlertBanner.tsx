'use client';

import React from 'react';
import { useAlertStore } from '../../store/useAlertStore';
import { CheckCircle2, X } from 'lucide-react';

export default function ActiveAlertBanner() {
  const { expiredNotice, dismissNotice } = useAlertStore();

  if (!expiredNotice) return null;

  return (
    <div className="fixed top-16 inset-x-4 z-[950] mx-auto max-w-md animate-in slide-in-from-top-4 duration-300">
      <div className="flex items-center justify-between rounded-xl border border-emerald-500/60 bg-emerald-950/90 p-3.5 text-white shadow-xl backdrop-blur-md">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-400">
            <CheckCircle2 className="h-5 w-5" />
          </div>
          <div>
            <span className="text-xs font-bold text-emerald-300 uppercase tracking-wide block">
              Corridor Cleared
            </span>
            <p className="text-xs text-slate-200 mt-0.5">{expiredNotice}</p>
          </div>
        </div>
        <button
          onClick={dismissNotice}
          className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white transition"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
