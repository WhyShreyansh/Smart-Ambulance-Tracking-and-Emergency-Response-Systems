'use client';

import React, { useState } from 'react';
import { useTripStore } from '../../store/useTripStore';
import { useAuthStore } from '../../store/useAuthStore';
import { UserRole } from '@ambulane/shared';
import {
  Route,
  Play,
  CheckCircle,
  AlertTriangle,
  RotateCcw,
  Loader2,
  Clock,
  Compass,
  RefreshCw
} from 'lucide-react';

export default function TripControls() {
  const { user, demoLogin } = useAuthStore();
  const {
    startCoords,
    selectedHospital,
    calculatedRoute,
    isCalculatingRoute,
    routeError,
    tripError,
    setTripError,
    calculateRoute,
    createAndStartTrip,
    activeTrip,
    completeTrip
  } = useTripStore();

  const [isStartingTrip, setIsStartingTrip] = useState(false);
  const [showEndModal, setShowEndModal] = useState(false);
  const [isEndingTrip, setIsEndingTrip] = useState(false);

  const canCalculate = startCoords && selectedHospital && !activeTrip;
  const canStart = calculatedRoute && !activeTrip;

  const handleStart = async () => {
    setIsStartingTrip(true);
    setTripError(null);

    // Auto-ensure Driver authentication if user is logged in as road user in another tab
    if (!user || user.role !== UserRole.AMBULANCE_DRIVER) {
      const ok = await demoLogin(UserRole.AMBULANCE_DRIVER);
      if (!ok) {
        setTripError('Driver authentication required. Please log in as Ambulance Driver.');
        setIsStartingTrip(false);
        return;
      }
    }

    await createAndStartTrip();
    setIsStartingTrip(false);
  };

  const handleEnd = async () => {
    setIsEndingTrip(true);
    await completeTrip();
    setIsEndingTrip(false);
    setShowEndModal(false);
  };

  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm space-y-3">
      <div className="flex items-center justify-between">
        <label className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
          <Route className="h-4 w-4 text-blue-600" />
          3. Route & Dispatch
        </label>
        {activeTrip && (
          <span className="rounded-full bg-red-100 px-2.5 py-0.5 text-[10px] font-bold text-red-700 animate-pulse">
            En Route
          </span>
        )}
      </div>

      {routeError && (
        <div className="rounded-xl bg-red-50 p-2.5 text-xs text-red-700 border border-red-200 flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 text-red-500 shrink-0" />
          <span>{routeError}</span>
        </div>
      )}

      {tripError && (
        <div className="rounded-xl bg-red-50 p-3 text-xs text-red-800 border border-red-200 space-y-2">
          <div className="flex items-center gap-2 font-bold text-red-700">
            <AlertTriangle className="h-4 w-4 text-red-600 shrink-0" />
            <span>{tripError}</span>
          </div>
          <button
            type="button"
            onClick={async () => {
              await demoLogin(UserRole.AMBULANCE_DRIVER);
              setTripError(null);
            }}
            className="flex items-center gap-1 rounded-lg bg-red-600 hover:bg-red-700 text-white font-bold px-2.5 py-1 text-[11px] shadow-sm transition"
          >
            <RefreshCw className="h-3 w-3" />
            <span>Re-authenticate as Driver</span>
          </button>
        </div>
      )}

      {/* Calculate Route Button */}
      {!calculatedRoute && !activeTrip && (
        <button
          type="button"
          onClick={calculateRoute}
          disabled={!canCalculate || isCalculatingRoute}
          className="w-full flex items-center justify-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold p-3 text-xs shadow-md transition active:scale-95"
        >
          {isCalculatingRoute ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Route className="h-4 w-4" />
          )}
          {isCalculatingRoute ? 'Calculating Route via OSRM...' : 'Calculate Emergency Route'}
        </button>
      )}

      {/* Route Summary Box */}
      {calculatedRoute && (
        <div className="rounded-xl border border-blue-100 bg-blue-50/70 p-3 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-blue-900">Route Summary</span>
            <button
              onClick={calculateRoute}
              disabled={isCalculatingRoute || !!activeTrip}
              className="text-[10px] text-blue-600 hover:text-blue-800 flex items-center gap-1 font-medium"
            >
              <RotateCcw className="h-3 w-3" /> Recalculate
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="bg-white/80 rounded-lg p-2 border border-blue-100/60">
              <span className="text-[10px] text-slate-500 uppercase block">Distance</span>
              <span className="font-bold text-slate-800 text-sm">
                {(calculatedRoute.distanceMeters / 1000).toFixed(1)} km
              </span>
            </div>
            <div className="bg-white/80 rounded-lg p-2 border border-blue-100/60">
              <span className="text-[10px] text-slate-500 uppercase block">Est. Time</span>
              <span className="font-bold text-slate-800 text-sm">
                ~{Math.round(calculatedRoute.durationSeconds / 60)} mins
              </span>
            </div>
          </div>
          {calculatedRoute.isFallback && (
            <p className="text-[10px] text-amber-700 bg-amber-100/60 p-1.5 rounded">
              Interpolated fallback route active (OSRM offline or demo mode)
            </p>
          )}
        </div>
      )}

      {/* Start Trip Button */}
      {!activeTrip && calculatedRoute && (
        <button
          type="button"
          onClick={handleStart}
          disabled={isStartingTrip}
          className="w-full flex items-center justify-center gap-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold p-3.5 text-xs shadow-lg transition active:scale-95"
        >
          {isStartingTrip ? (
            <Loader2 className="h-4 w-4 animate-spin text-white" />
          ) : (
            <Play className="h-4 w-4 fill-white" />
          )}
          Start Ambulance Trip
        </button>
      )}

      {/* Active Trip Information & End Trip Button */}
      {activeTrip && (
        <div className="space-y-2 pt-1">
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-xs space-y-1">
            <div className="flex justify-between text-slate-600">
              <span>Destination:</span>
              <span className="font-bold text-slate-800">{activeTrip.destinationName}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Status:</span>
              <span className="font-semibold text-emerald-600">EN ROUTE TO HOSPITAL</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowEndModal(true)}
            className="w-full flex items-center justify-center gap-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold p-3 text-xs transition"
          >
            <CheckCircle className="h-4 w-4 text-emerald-600" />
            Complete / End Ambulance Trip
          </button>
        </div>
      )}

      {/* End Trip Confirmation Modal */}
      {showEndModal && (
        <div className="fixed inset-0 z-[1200] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl space-y-4 animate-in zoom-in-95">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-600">
                <CheckCircle className="h-6 w-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">Complete Emergency Trip?</h3>
                <p className="text-xs text-slate-500">Ambulance arrived at destination hospital.</p>
              </div>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Confirming will conclude the active trip, deactivate any remaining emergency alerts for nearby drivers, and save the trip into history.
            </p>
            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowEndModal(false)}
                className="flex-1 rounded-xl border border-slate-200 p-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleEnd}
                disabled={isEndingTrip}
                className="flex-1 rounded-xl bg-emerald-600 p-2.5 text-xs font-bold text-white hover:bg-emerald-500 shadow-md"
              >
                {isEndingTrip ? 'Completing...' : 'Yes, Complete Trip'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
