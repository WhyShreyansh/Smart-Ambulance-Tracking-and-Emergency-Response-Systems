'use client';

import React, { useState } from 'react';
import { useAlertStore } from '../../store/useAlertStore';
import {
  Navigation,
  MapPin,
  Search,
  Loader2,
  AlertCircle,
  Flag,
  Crosshair,
  CheckCircle2,
  Sparkles,
  Wifi
} from 'lucide-react';
import { Coordinates } from '@ambulane/shared';
import { api } from '../../lib/api';

interface UserStatusPanelProps {
  userDestination?: Coordinates | null;
  setUserDestination?: (coords: Coordinates | null, address?: string) => void;
  destinationAddress?: string;
}

export default function UserStatusPanel({
  userDestination,
  setUserDestination,
  destinationAddress
}: UserStatusPanelProps) {
  const {
    userLocation,
    setUserLocation,
    setLocationPermission
  } = useAlertStore();

  // Current location search state
  const [currQuery, setCurrQuery] = useState('');
  const [isSearchingCurr, setIsSearchingCurr] = useState(false);
  const [currResults, setCurrResults] = useState<any[]>([]);

  // Destination search state
  const [destQuery, setDestQuery] = useState('');
  const [isSearchingDest, setIsSearchingDest] = useState(false);
  const [destResults, setDestResults] = useState<any[]>([]);

  // GPS state
  const [isLocating, setIsLocating] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(null);
  const [isPairingWithAmbulance, setIsPairingWithAmbulance] = useState(false);

  // Search Current Location
  const handleSearchCurrent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currQuery.trim()) return;

    setIsSearchingCurr(true);
    setStatusMsg(null);
    try {
      const res = await api.get('/routes/geocode', { params: { q: currQuery } });
      setCurrResults(res.data || []);
      if (!res.data || res.data.length === 0) {
        setStatusMsg({ type: 'info', text: 'No matches found. Try another street or landmark.' });
      }
    } catch {
      setStatusMsg({ type: 'error', text: 'Geocoding search failed. Try another keyword.' });
    } finally {
      setIsSearchingCurr(false);
    }
  };

  const handleSelectCurrent = (item: any) => {
    const coords = { latitude: item.latitude, longitude: item.longitude };
    setUserLocation(coords);
    setLocationPermission('granted');
    setCurrResults([]);
    setCurrQuery(item.displayName.split(',')[0]);
    setStatusMsg({
      type: 'success',
      text: `Current location set to: ${item.displayName.split(',')[0]}`
    });
  };

  // Search Destination ("Where to Go")
  const handleSearchDestination = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!destQuery.trim()) return;

    setIsSearchingDest(true);
    setStatusMsg(null);
    try {
      const res = await api.get('/routes/geocode', { params: { q: destQuery } });
      setDestResults(res.data || []);
      if (!res.data || res.data.length === 0) {
        setStatusMsg({ type: 'info', text: 'No destination matches found.' });
      }
    } catch {
      setStatusMsg({ type: 'error', text: 'Destination search failed.' });
    } finally {
      setIsSearchingDest(false);
    }
  };

  const handleSelectDestination = (item: any) => {
    const coords = { latitude: item.latitude, longitude: item.longitude };
    if (setUserDestination) {
      setUserDestination(coords, item.displayName);
    }
    setDestResults([]);
    setDestQuery(item.displayName.split(',')[0]);
    setStatusMsg({
      type: 'success',
      text: `Destination set to: ${item.displayName.split(',')[0]}`
    });
  };

  // Browser GPS Detection
  const handleGps = () => {
    setStatusMsg(null);
    if (!navigator.geolocation) {
      setStatusMsg({ type: 'error', text: 'Geolocation is not supported by your browser.' });
      return;
    }

    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const coords = {
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude
        };
        setIsLocating(false);
        setLocationPermission('granted');
        setUserLocation(coords);

        try {
          const res = await api.get('/routes/reverse-geocode', {
            params: { lat: coords.latitude, lon: coords.longitude }
          });
          setCurrQuery(res.data.address.split(',')[0]);
          setStatusMsg({ type: 'success', text: `GPS acquired: ${res.data.address.split(',')[0]}` });
        } catch {
          setStatusMsg({ type: 'success', text: `GPS coordinates acquired: ${coords.latitude.toFixed(4)}, ${coords.longitude.toFixed(4)}` });
        }
      },
      (err) => {
        setIsLocating(false);
        setLocationPermission('denied');
        setStatusMsg({ type: 'error', text: 'GPS permission denied. Please search or pin your location manually.' });
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 }
    );
  };

  // 1-Click Fast Pair with Active Ambulance for Real-Time Cross-Window Testing
  const handleFastPairWithAmbulance = async () => {
    setIsPairingWithAmbulance(true);
    setStatusMsg(null);
    try {
      const res = await api.get('/trips/corridor-point');
      if (res.data && res.data.recommendedUserLocation) {
        const target = res.data.recommendedUserLocation;
        setUserLocation(target);
        setLocationPermission('granted');
        setStatusMsg({
          type: 'success',
          text: `🎯 Paired! Placed 200m ahead of ambulance heading towards ${res.data.destinationName || 'Hospital'}.`
        });
      } else {
        // Fallback: Place along the known Indian demo route waypoint (Sri Aurobindo Marg, New Delhi)
        setUserLocation({ latitude: 28.5840, longitude: 77.2118 });
        setStatusMsg({
          type: 'info',
          text: 'Ambulance is not yet on a trip. Placed along Sri Aurobindo Marg, New Delhi (28.5840, 77.2118). Start an ambulance trip in the other window to test!'
        });
      }
    } catch {
      setUserLocation({ latitude: 28.5840, longitude: 77.2118 });
    } finally {
      setIsPairingWithAmbulance(false);
    }
  };

  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-100 text-blue-600">
            <Navigation className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">
              Road User Navigation
            </h3>
            <p className="text-[11px] text-slate-500">Search origin & destination</p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-bold text-emerald-700 border border-emerald-100">
          <Wifi className="h-3 w-3 animate-pulse" />
          <span>Real-Time Radar</span>
        </div>
      </div>

      {/* Status / Feedback banner */}
      {statusMsg && (
        <div
          className={`flex items-start gap-2 rounded-xl p-2.5 text-xs border ${
            statusMsg.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
              : statusMsg.type === 'error'
              ? 'bg-red-50 text-red-700 border-red-200'
              : 'bg-blue-50 text-blue-800 border-blue-200'
          }`}
        >
          {statusMsg.type === 'success' ? (
            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          )}
          <span>{statusMsg.text}</span>
        </div>
      )}

      {/* 1. CURRENT LOCATION SEARCH AREA */}
      <div className="space-y-2">
        <label className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center justify-between">
          <span className="flex items-center gap-1.5">
            <MapPin className="h-4 w-4 text-blue-600" />
            1. My Current Location
          </span>
          {userLocation && (
            <span className="font-mono text-[10px] text-blue-700 font-semibold">
              ({userLocation.latitude.toFixed(4)}, {userLocation.longitude.toFixed(4)})
            </span>
          )}
        </label>

        <form onSubmit={handleSearchCurrent} className="flex gap-1.5">
          <div className="relative flex-1">
            <input
              type="text"
              value={currQuery}
              onChange={(e) => setCurrQuery(e.target.value)}
              placeholder="Type current street, city, or address..."
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-blue-500 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={isSearchingCurr}
            className="rounded-xl bg-blue-600 hover:bg-blue-700 px-3 py-2 text-xs font-bold text-white shadow-sm flex items-center gap-1 transition"
          >
            {isSearchingCurr ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Search className="h-3.5 w-3.5" />
            )}
            Search
          </button>
        </form>

        {/* GPS quick button */}
        <button
          type="button"
          onClick={handleGps}
          disabled={isLocating}
          className="w-full flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 p-2 text-xs font-semibold text-slate-700 transition"
        >
          {isLocating ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin text-blue-600" />
          ) : (
            <Crosshair className="h-3.5 w-3.5 text-blue-600" />
          )}
          {isLocating ? 'Detecting GPS...' : 'Detect Device GPS Position'}
        </button>

        {/* Current Location Search Results */}
        {currResults.length > 0 && (
          <div className="space-y-1 rounded-xl border border-blue-200 bg-blue-50/50 p-2 max-h-36 overflow-y-auto">
            <span className="text-[10px] font-bold uppercase tracking-wider text-blue-800 block">
              Matching Places (Click to set):
            </span>
            {currResults.map((item, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => handleSelectCurrent(item)}
                className="w-full text-left rounded-lg p-1.5 text-xs font-medium text-slate-800 hover:bg-white hover:shadow-sm transition"
              >
                <div className="font-bold text-slate-900">{item.displayName.split(',')[0]}</div>
                <div className="text-[10px] text-slate-500 truncate">{item.displayName}</div>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* 2. WHERE HAVE TO GO (DESTINATION) AREA */}
      <div className="space-y-2 pt-2 border-t border-slate-100">
        <label className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center justify-between">
          <span className="flex items-center gap-1.5">
            <Flag className="h-4 w-4 text-purple-600" />
            2. Where Have to Go (Destination)
          </span>
          {userDestination && (
            <span className="rounded-full bg-purple-100 px-2 py-0.5 text-[10px] font-bold text-purple-800">
              Pin Set
            </span>
          )}
        </label>

        <form onSubmit={handleSearchDestination} className="flex gap-1.5">
          <div className="relative flex-1">
            <input
              type="text"
              value={destQuery}
              onChange={(e) => setDestQuery(e.target.value)}
              placeholder="Type destination address or landmark..."
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-purple-500 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={isSearchingDest}
            className="rounded-xl bg-purple-700 hover:bg-purple-600 px-3 py-2 text-xs font-bold text-white shadow-sm flex items-center gap-1 transition"
          >
            {isSearchingDest ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Search className="h-3.5 w-3.5" />
            )}
            Search
          </button>
        </form>

        {/* Destination Results */}
        {destResults.length > 0 && (
          <div className="space-y-1 rounded-xl border border-purple-200 bg-purple-50/50 p-2 max-h-36 overflow-y-auto">
            <span className="text-[10px] font-bold uppercase tracking-wider text-purple-800 block">
              Destination Matches (Click to pin):
            </span>
            {destResults.map((item, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => handleSelectDestination(item)}
                className="w-full text-left rounded-lg p-1.5 text-xs font-medium text-slate-800 hover:bg-white hover:shadow-sm transition"
              >
                <div className="font-bold text-slate-900">{item.displayName.split(',')[0]}</div>
                <div className="text-[10px] text-slate-500 truncate">{item.displayName}</div>
              </button>
            ))}
          </div>
        )}

        {/* Confirmed Destination Banner */}
        {userDestination && (
          <div className="rounded-xl bg-purple-50 border border-purple-200 p-2 text-xs flex items-center justify-between">
            <div className="truncate">
              <span className="text-[10px] font-bold uppercase text-purple-700 block">Going To:</span>
              <span className="font-bold text-slate-900 truncate block">
                {destinationAddress || 'Custom Destination Pin'}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setUserDestination && setUserDestination(null)}
              className="text-[10px] font-semibold text-purple-600 hover:text-purple-800 underline"
            >
              Clear
            </button>
          </div>
        )}
      </div>

      {/* 3. REAL-TIME TESTING HELPER BOX */}
      <div className="rounded-xl border border-amber-200 bg-gradient-to-br from-amber-50 to-orange-50 p-3 space-y-2">
        <div className="flex items-center gap-1.5 font-bold text-amber-900 text-xs">
          <Sparkles className="h-4 w-4 text-amber-600" />
          <span>Real-Time Cross-Window Alert Testing</span>
        </div>
        <p className="text-[11px] text-slate-600 leading-snug">
          Want to test the alert instantly? Click below to place yourself 200m ahead of the ambulance currently on duty:
        </p>

        <button
          type="button"
          onClick={handleFastPairWithAmbulance}
          disabled={isPairingWithAmbulance}
          className="w-full flex items-center justify-center gap-1.5 rounded-xl bg-amber-600 hover:bg-amber-500 p-2.5 text-xs font-bold text-white shadow-md shadow-amber-600/20 transition active:scale-95"
        >
          {isPairingWithAmbulance ? (
            <Loader2 className="h-4 w-4 animate-spin text-white" />
          ) : (
            <Crosshair className="h-4 w-4" />
          )}
          🎯 Pair with Active Ambulance (200m ahead)
        </button>
      </div>
    </div>
  );
}
