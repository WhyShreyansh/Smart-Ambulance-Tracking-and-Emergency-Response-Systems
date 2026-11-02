import React from 'react';
import { ShieldAlert } from 'lucide-react';

export default function SafetyDisclaimer() {
  return (
    <div className="rounded-2xl border border-amber-200/80 bg-amber-50/70 p-4 text-xs text-amber-900 shadow-sm backdrop-blur-sm">
      <div className="flex items-start gap-3">
        <ShieldAlert className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <span className="font-bold tracking-wide uppercase text-[11px] text-amber-950 block">
            Important Safety & Operational Disclaimer
          </span>
          <p className="leading-relaxed text-slate-700">
            This platform is an awareness advisory aid to assist nearby road users in preparing for approaching emergency vehicles.
            It <span className="font-semibold text-slate-900">does not</span> directly control traffic signals, guarantee an open road corridor, or replace official emergency dispatch (911/112).
            All drivers must continue obeying traffic laws, signal lights, and prioritize safe maneuvering at all times.
          </p>
        </div>
      </div>
    </div>
  );
}
