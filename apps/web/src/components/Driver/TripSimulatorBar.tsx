'use client';

import React, { useEffect, useRef } from 'react';
import { useTripStore } from '../../store/useTripStore';
import {
  Play,
  Pause,
  SkipForward,
  SkipBack,
  Gauge,
  Navigation,
  Compass
} from 'lucide-react';

export default function TripSimulatorBar() {
  const {
    activeTrip,
    calculatedRoute,
    currentWaypointIndex,
    isSimulatingMovement,
    simulationSpeed,
    updateAmbulancePosition,
    setSimulatingMovement,
    setSimulationSpeed
  } = useTripStore();

  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const waypoints = activeTrip?.routePolyline || calculatedRoute?.coordinates || [];
  const totalWaypoints = waypoints.length;
  const progressPercent = totalWaypoints > 1 ? Math.round((currentWaypointIndex / (totalWaypoints - 1)) * 100) : 0;

  useEffect(() => {
    if (isSimulatingMovement && totalWaypoints > 0) {
      timerRef.current = setInterval(() => {
        const nextIndex = currentWaypointIndex + 1;
        if (nextIndex < totalWaypoints) {
          const pt = waypoints[nextIndex];
          updateAmbulancePosition({ latitude: pt[0], longitude: pt[1] }, nextIndex);
        } else {
          // Reached destination!
          setSimulatingMovement(false);
        }
      }, simulationSpeed);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [
    isSimulatingMovement,
    currentWaypointIndex,
    totalWaypoints,
    waypoints,
    simulationSpeed,
    updateAmbulancePosition,
    setSimulatingMovement
  ]);

  if (!activeTrip && !calculatedRoute) return null;

  const handleStepForward = () => {
    if (currentWaypointIndex < totalWaypoints - 1) {
      const nextIndex = currentWaypointIndex + 1;
      const pt = waypoints[nextIndex];
      updateAmbulancePosition({ latitude: pt[0], longitude: pt[1] }, nextIndex);
    }
  };

  const handleStepBack = () => {
    if (currentWaypointIndex > 0) {
      const prevIndex = currentWaypointIndex - 1;
      const pt = waypoints[prevIndex];
      updateAmbulancePosition({ latitude: pt[0], longitude: pt[1] }, prevIndex);
    }
  };

  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm space-y-3">
      <div className="flex items-center justify-between">
        <label className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
          <Gauge className="h-4 w-4 text-purple-600" />
          Real-Time Movement Simulator
        </label>
        <span className="rounded-full bg-purple-100 text-purple-800 text-[10px] font-bold px-2 py-0.5">
          Step {currentWaypointIndex + 1} of {totalWaypoints || 1}
        </span>
      </div>

      {/* Progress Bar */}
      <div className="space-y-1">
        <div className="flex justify-between text-[11px] text-slate-500 font-medium">
          <span>Route Progress</span>
          <span>{progressPercent}%</span>
        </div>
        <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-blue-500 to-red-500 transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {/* Controls */}
      <div className="flex items-center justify-between gap-2 pt-1">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleStepBack}
            disabled={currentWaypointIndex === 0}
            title="Step Backward"
            className="rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 disabled:opacity-40 transition"
          >
            <SkipBack className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => setSimulatingMovement(!isSimulatingMovement)}
            className={`flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold shadow-sm transition ${
              isSimulatingMovement
                ? 'bg-amber-500 text-white hover:bg-amber-600'
                : 'bg-slate-900 text-white hover:bg-slate-800'
            }`}
          >
            {isSimulatingMovement ? (
              <>
                <Pause className="h-3.5 w-3.5 fill-white" /> Pause Drive
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5 fill-white" /> Auto Drive
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleStepForward}
            disabled={currentWaypointIndex >= totalWaypoints - 1}
            title="Step Forward"
            className="rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 disabled:opacity-40 transition"
          >
            <SkipForward className="h-4 w-4" />
          </button>
        </div>

        {/* Speed Toggle */}
        <div className="flex items-center gap-1 text-[11px] bg-slate-100 rounded-lg p-1">
          <button
            type="button"
            onClick={() => setSimulationSpeed(1500)}
            className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
              simulationSpeed === 1500 ? 'bg-white shadow text-slate-900' : 'text-slate-500'
            }`}
          >
            1x
          </button>
          <button
            type="button"
            onClick={() => setSimulationSpeed(700)}
            className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
              simulationSpeed === 700 ? 'bg-white shadow text-slate-900' : 'text-slate-500'
            }`}
          >
            2x
          </button>
          <button
            type="button"
            onClick={() => setSimulationSpeed(350)}
            className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
              simulationSpeed === 350 ? 'bg-white shadow text-slate-900' : 'text-slate-500'
            }`}
          >
            4x
          </button>
        </div>
      </div>
    </div>
  );
}
