'use client';

import React, { useState } from 'react';
import { useAlertStore } from '../../store/useAlertStore';
import {
  Navigation,
  MapPin,
  Shield,
  Wifi,
  AlertCircle,
  Loader2,
  Check
} from 'lucide-react';
import { Coordinates } from '@ambulane/shared';

interface UserStatusPanelProps {
  onManualPinClick?: () => void;
}

export default function UserStatusPanel({ onManualPinClick }: UserStatusPanelProps) {
  const {
    userLocation,
    locationPermission,
    setUserLocation,
    setLocationPermission
  } = useAlertStore();

  const [isLocating, setIsLocating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const requestGps = () => {
    setErrorMsg(null);
    if (!navigator.geolocation) {
      setErrorMsg('Browser does not support geolocation.');
      setLocationPermission('unavailable');
      return;
    }

    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setIsLocating(false);
        setLocationPermission('granted');
        setUserLocation({
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude
        });
      },
      (err) => {
        setIsLocating(false);
        if (err.code === err.PERMISSION_DENIED) {
          setLocationPermission('denied');
          setErrorMsg('Location access was denied. You can set your position manually below.');
        } else {
          setLocationPermission('unavailable');
          setErrorMsg('Location timed out or unavailable. Try manual position.');
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 }
    );
  };

  const setSamplePosition = (name: string, coords: Coordinates) => {
    setUserLocation(coords);
    setLocationPermission('granted');
  };

  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-100 text-blue-600">
            <Navigation className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">
              Road User Presence
            </h3>
            <p className="text-[11px] text-slate-500">Live corridor monitoring</p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-bold text-emerald-700 border border-emerald-100">
          <Wifi className="h-3 w-3 animate-pulse" />
          <span>Socket Active</span>
        </div>
      </div>

      {/* GPS Location Button */}
      <div className="space-y-2">
        <button
          type="button"
          onClick={requestGps}
          disabled={isLocating}
          className="w-full flex items-center justify-center gap-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold p-3 text-xs shadow-md transition active:scale-95"
        >
          {isLocating ? (
            <Loader2 className="h-4 w-4 animate-spin text-white" />
          ) : (
            <Navigation className="h-4 w-4 text-blue-400" />
          )}
          {isLocating ? 'Acquiring GPS...' : 'Acquire My GPS Location'}
        </button>

        {errorMsg && (
          <div className="flex items-center gap-2 rounded-xl bg-amber-50 p-2.5 text-xs text-amber-800 border border-amber-200">
            <AlertCircle className="h-4 w-4 shrink-0 text-amber-600" />
            <span>{errorMsg}</span>
          </div>
        )}
      </div>

      {/* Current Coords Display */}
      {userLocation && (
        <div className="rounded-xl bg-slate-50 border border-slate-100 p-3 space-y-1 text-xs">
          <div className="flex justify-between items-center">
            <span className="text-slate-500 font-medium">Registered Latitude:</span>
            <span className="font-mono font-bold text-slate-800">{userLocation.latitude.toFixed(5)}</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-slate-500 font-medium">Registered Longitude:</span>
            <span className="font-mono font-bold text-slate-800">{userLocation.longitude.toFixed(5)}</span>
          </div>
        </div>
      )}

      {/* Quick Test Positions for Demo Presentation */}
      <div className="space-y-1.5 pt-1">
        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
          Quick Demo Placement (Click to relocate):
        </span>
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => setSamplePosition('In Corridor', { latitude: 37.7774, longitude: -122.4166 })}
            className="rounded-lg border border-slate-200 bg-slate-50 hover:bg-blue-50 hover:border-blue-300 p-2 text-[11px] font-medium text-slate-700 text-left transition"
          >
            🚗 <span className="font-bold">In Corridor</span> (~250m ahead)
          </button>
          <button
            type="button"
            onClick={() => setSamplePosition('Off Corridor', { latitude: 37.7745, longitude: -122.4230 })}
            className="rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 p-2 text-[11px] font-medium text-slate-700 text-left transition"
          >
            🛣️ <span className="font-bold">Off Route</span> (Parallel Ave)
          </button>
        </div>
      </div>

      {/* Safety Instructions */}
      <div className="rounded-xl border border-slate-100 bg-slate-50/80 p-3 text-[11px] text-slate-600 space-y-1">
        <div className="flex items-center gap-1.5 font-bold text-slate-800">
          <Shield className="h-3.5 w-3.5 text-blue-600" />
          <span>Road User Safety Principles</span>
        </div>
        <p className="leading-relaxed">
          Never make abrupt or dangerous maneuvers. Check mirrors, use directional indicators, yield right of way safely, and obey traffic control devices.
        </p>
      </div>
    </div>
  );
}
