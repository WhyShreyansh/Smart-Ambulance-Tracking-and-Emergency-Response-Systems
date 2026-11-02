'use client';

import React, { useState } from 'react';
import { useTripStore } from '../../store/useTripStore';
import { MapPin, Navigation, Search, Loader2, AlertCircle } from 'lucide-react';
import { api } from '../../lib/api';

export default function LocationInputPanel() {
  const { startCoords, startAddress, setStartCoords } = useTripStore();
  const [mode, setMode] = useState<'gps' | 'manual'>('gps');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [isLoadingGps, setIsLoadingGps] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleUseGps = () => {
    setErrorMsg(null);
    if (!navigator.geolocation) {
      setErrorMsg('Geolocation is not supported by your browser.');
      return;
    }

    setIsLoadingGps(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const coords = {
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude
        };

        try {
          const res = await api.get('/routes/reverse-geocode', {
            params: { lat: coords.latitude, lon: coords.longitude }
          });
          setStartCoords(coords, res.data.address);
        } catch {
          setStartCoords(coords, `GPS (${coords.latitude.toFixed(4)}, ${coords.longitude.toFixed(4)})`);
        } finally {
          setIsLoadingGps(false);
        }
      },
      (err) => {
        setIsLoadingGps(false);
        if (err.code === err.PERMISSION_DENIED) {
          setErrorMsg('Location permission denied. Please search or set manually.');
        } else {
          setErrorMsg('Unable to retrieve GPS coordinates. Please search manually.');
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 }
    );
  };

  const handleSearchManual = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;

    setIsSearching(true);
    setErrorMsg(null);
    try {
      const res = await api.get('/routes/geocode', { params: { q: searchQuery } });
      setSearchResults(res.data);
      if (res.data.length === 0) {
        setErrorMsg('No matching addresses found. Try a different query.');
      }
    } catch {
      setErrorMsg('Search failed. Using fallback locations.');
    } finally {
      setIsSearching(false);
    }
  };

  const handleSelectLocation = (loc: any) => {
    setStartCoords(
      { latitude: loc.latitude, longitude: loc.longitude },
      loc.displayName
    );
    setSearchResults([]);
  };

  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm space-y-3">
      <div className="flex items-center justify-between">
        <label className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
          <MapPin className="h-4 w-4 text-emergency-600" />
          1. Origin Location
        </label>
        <div className="flex bg-slate-100 rounded-lg p-0.5 text-xs">
          <button
            type="button"
            onClick={() => { setMode('gps'); handleUseGps(); }}
            className={`px-2.5 py-1 rounded-md font-medium transition ${
              mode === 'gps' ? 'bg-white shadow text-slate-900' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            GPS
          </button>
          <button
            type="button"
            onClick={() => setMode('manual')}
            className={`px-2.5 py-1 rounded-md font-medium transition ${
              mode === 'manual' ? 'bg-white shadow text-slate-900' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Manual
          </button>
        </div>
      </div>

      {mode === 'gps' ? (
        <div className="space-y-2">
          <button
            type="button"
            onClick={handleUseGps}
            disabled={isLoadingGps}
            className="w-full flex items-center justify-center gap-2 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 p-2.5 text-xs font-semibold text-slate-800 transition"
          >
            {isLoadingGps ? (
              <Loader2 className="h-4 w-4 animate-spin text-emergency-600" />
            ) : (
              <Navigation className="h-4 w-4 text-emergency-600" />
            )}
            {isLoadingGps ? 'Detecting GPS Location...' : 'Detect Current GPS Location'}
          </button>
        </div>
      ) : (
        <div className="space-y-2">
          <form onSubmit={handleSearchManual} className="flex gap-1.5">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Enter start street or address..."
              className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-emergency-500 focus:outline-none"
            />
            <button
              type="submit"
              disabled={isSearching}
              className="rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white hover:bg-slate-800 transition flex items-center gap-1 shadow-sm"
            >
              {isSearching ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Search className="h-3.5 w-3.5" />}
              <span>Search</span>
            </button>
          </form>

          {searchResults.length > 0 && (
            <div className="max-h-40 overflow-y-auto rounded-xl border border-slate-100 bg-slate-50 p-1 space-y-1">
              {searchResults.map((item, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleSelectLocation(item)}
                  className="w-full text-left rounded-lg p-2 text-[11px] text-slate-700 hover:bg-white hover:shadow-sm transition"
                >
                  {item.displayName}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {errorMsg && (
        <div className="flex items-center gap-1.5 text-xs text-red-600 bg-red-50 p-2 rounded-lg">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Selected start confirmation */}
      {startCoords && (
        <div className="rounded-xl bg-slate-50 border border-slate-100 p-2.5 text-xs flex items-center justify-between">
          <div className="truncate pr-2">
            <span className="text-[10px] font-semibold text-slate-500 uppercase block">Selected Start:</span>
            <span className="font-medium text-slate-800 truncate block">{startAddress}</span>
          </div>
          <span className="shrink-0 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
            Ready
          </span>
        </div>
      )}
    </div>
  );
}
