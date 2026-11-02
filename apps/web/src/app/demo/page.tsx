'use client';

import React, { useState, useEffect, useRef } from 'react';
import LeafletMap from '../../components/Map/LeafletMap';
import { api } from '../../lib/api';
import {
  Play,
  Pause,
  RotateCcw,
  Siren,
  Car,
  Building2,
  CheckCircle2,
  ShieldAlert,
  Radio,
  Flame,
  ArrowRight,
  Info
} from 'lucide-react';

export default function DemoPage() {
  const [scenario, setScenario] = useState<any>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [emergencyActive, setEmergencyActive] = useState(false);
  const [activeAlerts, setActiveAlerts] = useState<{ [key: string]: boolean }>({});
  const [expiredAlerts, setExpiredAlerts] = useState<{ [key: string]: boolean }>({});
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    api.get('/demo/scenario').then((res) => {
      setScenario(res.data);
    });
  }, []);

  const waypoints = scenario?.simulatedRoute || [];
  const currentCoord = waypoints[currentIndex]
    ? { latitude: waypoints[currentIndex][0], longitude: waypoints[currentIndex][1] }
    : { latitude: 37.7749, longitude: -122.4194 };

  // Calculate distance from ambulance to each simulated user
  const userDistances = (scenario?.simulatedUsers || []).map((u: any) => {
    const dLat = ((u.latitude - currentCoord.latitude) * Math.PI) / 180;
    const dLon = ((u.longitude - currentCoord.longitude) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((currentCoord.latitude * Math.PI) / 180) *
        Math.cos((u.latitude * Math.PI) / 180) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    const dist = 6371000 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    // Has ambulance passed?
    const isPassed = currentIndex >= (u.id === 'demo-user-1' ? 5 : u.id === 'demo-user-2' ? 8 : 10);
    const inCorridor = u.expectedToAlert && !isPassed && dist <= 300;

    return {
      ...u,
      liveDistanceMeters: Math.round(dist),
      isApproaching: inCorridor && emergencyActive,
      isPassed: isPassed && emergencyActive
    };
  });

  // Simulator loop
  useEffect(() => {
    if (isPlaying && waypoints.length > 0) {
      timerRef.current = setInterval(() => {
        setCurrentIndex((prev) => {
          if (prev < waypoints.length - 1) {
            return prev + 1;
          } else {
            setIsPlaying(false);
            return prev;
          }
        });
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isPlaying, waypoints]);

  const handleReset = () => {
    setIsPlaying(false);
    setCurrentIndex(0);
    setEmergencyActive(false);
  };

  const handleStartAutoDemo = () => {
    handleReset();
    setEmergencyActive(true);
    setIsPlaying(true);
  };

  return (
    <div className="flex h-[calc(100vh-65px)] flex-col lg:flex-row overflow-hidden bg-slate-100">
      {/* Left Demo Control & Narrative Panel */}
      <aside className="w-full lg:w-[460px] lg:shrink-0 flex flex-col border-r border-slate-200 bg-white overflow-y-auto z-20 shadow-md">
        {/* Banner with Clear DEMO MODE label */}
        <div className="border-b border-amber-200 bg-amber-50 p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="flex h-3 w-3 rounded-full bg-amber-500 animate-ping" />
              <span className="rounded-md bg-amber-600 px-2 py-0.5 text-[11px] font-black uppercase tracking-wider text-white">
                DEMO MODE
              </span>
            </div>
            <span className="text-[11px] font-bold text-amber-900">
              Interactive Scenario Runner
            </span>
          </div>
          <p className="mt-1 text-xs text-amber-800 leading-snug">
            Demonstrating route-aware proximity filtering, lane clearance warnings, and alert expiry.
          </p>
        </div>

        {/* Narrative & Controls */}
        <div className="p-4 space-y-4 flex-1">
          {/* 1-Click Launch Button */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-3">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-700 block">
              1. Automated Scenario Execution
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleStartAutoDemo}
                className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-emergency-600 hover:bg-emergency-500 text-white font-bold p-3 text-xs shadow-md transition active:scale-95"
              >
                <Play className="h-4 w-4 fill-white" />
                Run Full Guided Scenario
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="rounded-xl border border-slate-200 bg-white p-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Emergency Alert Toggle */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2.5 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
                2. Emergency Beacon State
              </span>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                  emergencyActive
                    ? 'bg-red-100 text-red-700 border border-red-200 animate-pulse'
                    : 'bg-slate-100 text-slate-500'
                }`}
              >
                {emergencyActive ? 'Beacon Active' : 'Beacon Inactive'}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setEmergencyActive(!emergencyActive)}
              className={`w-full flex items-center justify-center gap-2 rounded-xl p-3 text-xs font-bold shadow transition ${
                emergencyActive
                  ? 'bg-red-600 text-white hover:bg-red-700'
                  : 'bg-slate-900 text-white hover:bg-slate-800'
              }`}
            >
              <Siren className="h-4 w-4" />
              {emergencyActive ? 'Deactivate Emergency Siren' : 'Toggle Emergency Alert'}
            </button>
          </div>

          {/* Stepper Movement Controls */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2 shadow-sm">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-slate-700">Ambulance Position</span>
              <span className="font-mono text-slate-500">
                Waypoint {currentIndex + 1} / {waypoints.length || 1}
              </span>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setIsPlaying(!isPlaying)}
                className="flex-1 rounded-xl bg-slate-100 hover:bg-slate-200 p-2 text-xs font-semibold text-slate-800 transition flex items-center justify-center gap-1.5"
              >
                {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5 fill-slate-800" />}
                {isPlaying ? 'Pause' : 'Play'}
              </button>
              <button
                type="button"
                onClick={() => setCurrentIndex((c) => Math.min(waypoints.length - 1, c + 1))}
                disabled={currentIndex >= waypoints.length - 1}
                className="flex-1 rounded-xl bg-slate-100 hover:bg-slate-200 p-2 text-xs font-semibold text-slate-800 disabled:opacity-40 transition"
              >
                Next Step →
              </button>
            </div>
          </div>

          {/* Live Road Users Proximity Status Table */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3 shadow-sm">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
              <Radio className="h-4 w-4 text-purple-600" />
              3. Simulated Road Users Proximity Matrix
            </span>

            <div className="space-y-2 text-xs">
              {userDistances.map((u: any) => {
                let badge = (
                  <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] text-slate-500 font-semibold">
                    Idle (&gt;300m)
                  </span>
                );

                if (!u.expectedToAlert) {
                  badge = (
                    <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] text-slate-500 font-semibold">
                      Off-Route Filtered
                    </span>
                  );
                } else if (u.isPassed) {
                  badge = (
                    <span className="rounded bg-emerald-100 text-emerald-800 px-2 py-0.5 text-[10px] font-bold">
                      Passed (Expired)
                    </span>
                  );
                } else if (u.isApproaching) {
                  badge = (
                    <span className="rounded bg-red-100 text-red-700 border border-red-200 px-2 py-0.5 text-[10px] font-black animate-pulse">
                      🚨 ALERT ACTIVE
                    </span>
                  );
                }

                return (
                  <div
                    key={u.id}
                    className={`rounded-xl border p-3 transition ${
                      u.isApproaching
                        ? 'border-red-500 bg-red-50/70'
                        : u.isPassed
                        ? 'border-emerald-200 bg-emerald-50/50'
                        : 'border-slate-100 bg-slate-50/50'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-900">{u.name}</span>
                      {badge}
                    </div>
                    <div className="flex justify-between items-center text-[11px] text-slate-500 mt-1">
                      <span>Distance: {u.liveDistanceMeters}m</span>
                      <span className="italic">{u.description}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </aside>

      {/* Main Map */}
      <main className="relative flex-1 h-[45vh] lg:h-full">
        <LeafletMap
          center={[37.7810, -122.4135]}
          zoom={14}
          ambulanceLocation={currentCoord}
          hospitalLocation={
            scenario?.destinationHospital
              ? {
                  latitude: scenario.destinationHospital.latitude,
                  longitude: scenario.destinationHospital.longitude
                }
              : null
          }
          routePolyline={waypoints}
          isEmergencyActive={emergencyActive}
          otherUsers={(scenario?.simulatedUsers || []).map((u: any) => {
            const isPassed = currentIndex >= (u.id === 'demo-user-1' ? 5 : u.id === 'demo-user-2' ? 8 : 10);
            const dist = userDistances.find((d: any) => d.id === u.id)?.liveDistanceMeters || 500;
            const isAlerted = emergencyActive && u.expectedToAlert && !isPassed && dist <= 300;
            return {
              id: u.id,
              name: u.name,
              latitude: u.latitude,
              longitude: u.longitude,
              isAlerted,
              isSimulated: true
            };
          })}
          className="h-full w-full"
        />

        {/* Floating Demo Instructions Overlay */}
        <div className="absolute top-4 left-4 z-[400] max-w-sm rounded-2xl bg-white/95 p-3.5 shadow-xl backdrop-blur-md border border-slate-200 text-xs space-y-1.5">
          <div className="flex items-center gap-1.5 font-bold text-slate-900">
            <Info className="h-4 w-4 text-amber-600" />
            <span>Demonstration Walkthrough Guide</span>
          </div>
          <p className="text-[11px] text-slate-600 leading-snug">
            Press <span className="font-bold text-slate-800">Run Full Guided Scenario</span>.
            Watch the ambulance move along the route: Sarah Connor receives an alert when &lt;300m, which expires when passed. Marcus Vance receives an alert next. Elena Rostova on the parallel road remains unaffected.
          </p>
        </div>
      </main>
    </div>
  );
}
