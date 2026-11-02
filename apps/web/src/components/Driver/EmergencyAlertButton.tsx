'use client';

import React, { useState } from 'react';
import { useTripStore } from '../../store/useTripStore';
import {
  Siren,
  AlertOctagon,
  Users,
  ShieldCheck,
  StopCircle,
  Loader2,
  Radio
} from 'lucide-react';

export default function EmergencyAlertButton() {
  const {
    activeTrip,
    isEmergencyActive,
    eligibleUsersCount,
    activateEmergencyAlert,
    deactivateEmergencyAlert
  } = useTripStore();

  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [isActivating, setIsActivating] = useState(false);
  const [isDeactivating, setIsDeactivating] = useState(false);

  const handleConfirmActivate = async () => {
    setIsActivating(true);
    await activateEmergencyAlert(300);
    setIsActivating(false);
    setShowConfirmModal(false);
  };

  const handleDeactivate = async () => {
    setIsDeactivating(true);
    await deactivateEmergencyAlert();
    setIsDeactivating(false);
  };

  if (!activeTrip) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/60 p-4 text-center">
        <Siren className="mx-auto h-8 w-8 text-slate-300" />
        <p className="mt-1 text-xs text-slate-500 font-medium">
          Start a trip to enable the Emergency Alert beacon.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {!isEmergencyActive ? (
        /* Large Prominent Inactive Emergency Button */
        <button
          type="button"
          onClick={() => setShowConfirmModal(true)}
          className="w-full relative overflow-hidden group flex items-center justify-center gap-3 rounded-2xl bg-gradient-to-r from-red-600 to-emergency-600 hover:from-red-500 hover:to-emergency-500 text-white font-black p-5 shadow-xl shadow-red-500/25 active:scale-[0.98] transition-all"
        >
          <div className="absolute inset-0 bg-white/10 opacity-0 group-hover:opacity-100 transition-opacity" />
          <Siren className="h-7 w-7 animate-bounce shrink-0" />
          <div className="text-left">
            <span className="block text-base tracking-wider uppercase font-black">
              SEND EMERGENCY ALERT
            </span>
            <span className="block text-[11px] font-normal text-red-100">
              Broadcasts to road users within 300m approach corridor
            </span>
          </div>
        </button>
      ) : (
        /* Emergency Active State */
        <div className="rounded-2xl border-2 border-red-500 bg-red-50/80 p-4 shadow-lg shadow-red-500/10 space-y-3 animate-pulseGlow">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="relative flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-red-600"></span>
              </span>
              <span className="text-xs font-black tracking-wider text-red-700 uppercase">
                EMERGENCY ALERT ACTIVE
              </span>
            </div>
            <span className="rounded-full bg-red-600 text-white text-[10px] font-bold px-2.5 py-0.5 uppercase tracking-wide">
              Live Beacon
            </span>
          </div>

          <div className="flex items-center justify-between rounded-xl bg-white p-3 border border-red-200">
            <div className="flex items-center gap-2.5">
              <Users className="h-5 w-5 text-red-600" />
              <div>
                <span className="text-[10px] font-bold text-slate-500 uppercase block">
                  Eligible Nearby Users
                </span>
                <span className="text-lg font-black text-slate-900 leading-none">
                  {eligibleUsersCount} {eligibleUsersCount === 1 ? 'vehicle' : 'vehicles'} in corridor
                </span>
              </div>
            </div>
            <Radio className="h-5 w-5 text-red-500 animate-pulse" />
          </div>

          <button
            type="button"
            onClick={handleDeactivate}
            disabled={isDeactivating}
            className="w-full flex items-center justify-center gap-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold p-3 text-xs transition"
          >
            {isDeactivating ? (
              <Loader2 className="h-4 w-4 animate-spin text-white" />
            ) : (
              <StopCircle className="h-4 w-4 text-red-400" />
            )}
            Deactivate Emergency Alert
          </button>
        </div>
      )}

      {/* Confirmation Dialog to Prevent Accidental Activation */}
      {showConfirmModal && (
        <div className="fixed inset-0 z-[1200] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in-50">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl space-y-4 border border-red-100 animate-in zoom-in-95">
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-red-100 text-red-600 shrink-0">
                <AlertOctagon className="h-7 w-7" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  Confirm Emergency Broadcast
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  Active Emergency Alert Activation
                </p>
              </div>
            </div>

            <div className="rounded-xl bg-red-50/70 border border-red-100 p-3.5 text-xs text-slate-700 space-y-1.5">
              <p className="font-semibold text-red-900">
                This will send real-time notifications to road users within 300m:
              </p>
              <ul className="list-disc pl-4 space-y-1 text-slate-600">
                <li>Normal users in your forward route corridor receive an immediate alert.</li>
                <li>Provides lane-clearance guidance (e.g. pull over to right curb).</li>
                <li>Location updates dynamically stream as your vehicle advances.</li>
                <li>Alerts automatically expire once your vehicle passes each user.</li>
              </ul>
            </div>

            <div className="flex gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setShowConfirmModal(false)}
                className="flex-1 rounded-xl border border-slate-200 p-3 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmActivate}
                disabled={isActivating}
                className="flex-1 flex items-center justify-center gap-1.5 rounded-xl bg-red-600 hover:bg-red-500 p-3 text-xs font-bold text-white shadow-lg shadow-red-600/30 transition active:scale-95"
              >
                {isActivating ? (
                  <Loader2 className="h-4 w-4 animate-spin text-white" />
                ) : (
                  <Siren className="h-4 w-4" />
                )}
                {isActivating ? 'Broadcasting...' : 'Yes, Activate Alert'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
