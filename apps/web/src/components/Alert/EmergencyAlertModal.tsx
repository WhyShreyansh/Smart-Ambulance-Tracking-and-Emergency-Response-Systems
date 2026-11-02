'use client';

import React from 'react';
import { useAlertStore } from '../../store/useAlertStore';
import {
  Siren,
  CheckCircle2,
  Navigation,
  X,
  ShieldAlert,
  Clock,
  Compass
} from 'lucide-react';

export default function EmergencyAlertModal() {
  const {
    currentAlert,
    hasAcknowledged,
    acknowledgeAlert,
    dismissAlert
  } = useAlertStore();

  if (!currentAlert) return null;

  const isCritical = currentAlert.urgencyLevel === 'CRITICAL' || currentAlert.distanceMeters < 150;

  return (
    <div className="fixed inset-x-4 top-20 z-[1000] mx-auto max-w-lg animate-in slide-in-from-top-6 duration-300 md:top-24">
      <div
        className={`overflow-hidden rounded-2xl border-2 shadow-2xl backdrop-blur-xl transition-all ${
          isCritical
            ? 'border-red-600 bg-red-950/90 text-white shadow-red-500/30'
            : 'border-amber-500 bg-slate-900/95 text-white shadow-amber-500/20'
        }`}
      >
        {/* Urgent Header Bar */}
        <div
          className={`flex items-center justify-between px-5 py-3 ${
            isCritical ? 'bg-red-600 animate-pulse' : 'bg-amber-600'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <Siren className="h-6 w-6 text-white animate-bounce" />
            <span className="text-sm font-black tracking-wider uppercase text-white">
              🚨 AMBULANCE APPROACHING
            </span>
          </div>
          <button
            onClick={dismissAlert}
            className="rounded-lg p-1 text-white/80 hover:bg-black/20 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Card Content */}
        <div className="p-5 space-y-4">
          {/* Main Distance and Direction High-Visibility Box */}
          <div className="flex items-center justify-between rounded-xl bg-black/40 p-4 border border-white/10">
            <div>
              <span className="text-xs font-semibold text-slate-300 uppercase tracking-wide">
                Live Distance
              </span>
              <div className="flex items-baseline gap-1 mt-0.5">
                <span className="text-3xl font-black text-red-400">
                  {currentAlert.distanceMeters}
                </span>
                <span className="text-sm font-bold text-slate-300">metres away</span>
              </div>
            </div>
            <div className="text-right">
              <span className="text-xs font-semibold text-slate-300 uppercase tracking-wide flex items-center gap-1 justify-end">
                <Compass className="h-3.5 w-3.5 text-amber-400" /> Direction
              </span>
              <span className="text-sm font-bold text-amber-300 mt-1 block">
                {currentAlert.directionText}
              </span>
            </div>
          </div>

          {/* Lane Clearance Guidance Notice */}
          <div className="rounded-xl border border-red-500/40 bg-red-900/30 p-3.5 flex items-start gap-3">
            <ShieldAlert className="h-5 w-5 text-red-400 shrink-0 mt-0.5" />
            <div>
              <span className="text-xs font-bold text-red-200 uppercase tracking-wider block">
                Road Clearance Guidance
              </span>
              <p className="text-sm font-medium text-white mt-0.5 leading-snug">
                {currentAlert.laneInstruction}
              </p>
            </div>
          </div>

          {/* Trip Details */}
          <div className="grid grid-cols-2 gap-2 text-xs text-slate-300 bg-white/5 rounded-lg p-2.5">
            <div>
              <span className="text-slate-400">Emergency Unit:</span>{' '}
              <span className="font-semibold text-white">{currentAlert.vehicleNumber}</span>
            </div>
            <div>
              <span className="text-slate-400">Destination:</span>{' '}
              <span className="font-semibold text-white truncate block">
                {currentAlert.destinationName}
              </span>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-3 pt-1">
            {!hasAcknowledged ? (
              <button
                onClick={acknowledgeAlert}
                className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-emerald-900/40 transition active:scale-95"
              >
                <CheckCircle2 className="h-4 w-4" />
                I Acknowledge (Giving Way)
              </button>
            ) : (
              <div className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-emerald-950/60 border border-emerald-500/40 px-4 py-2.5 text-xs font-semibold text-emerald-300">
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                Acknowledged — Drive Safe
              </div>
            )}

            <button
              onClick={dismissAlert}
              className="rounded-xl border border-white/20 bg-white/10 hover:bg-white/20 px-4 py-3 text-sm font-medium text-slate-200 transition"
            >
              Dismiss
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
