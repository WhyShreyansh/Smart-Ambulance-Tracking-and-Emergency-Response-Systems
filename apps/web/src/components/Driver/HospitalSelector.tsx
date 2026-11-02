'use client';

import React, { useState, useEffect } from 'react';
import { useTripStore } from '../../store/useTripStore';
import { Hospital } from '@ambulane/shared';
import {
  Building2,
  Bed,
  Search,
  CheckCircle,
  MapPin,
  Loader2,
  Navigation
} from 'lucide-react';
import { api } from '../../lib/api';

export default function HospitalSelector() {
  const { selectedHospital, setSelectedHospital } = useTripStore();
  const [hospitals, setHospitals] = useState<Hospital[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchingGeocode, setIsSearchingGeocode] = useState(false);
  const [customSearchResults, setCustomSearchResults] = useState<any[]>([]);

  useEffect(() => {
    api
      .get('/hospitals')
      .then((res) => setHospitals(res.data))
      .catch((err) => console.error('Failed to load hospitals:', err));
  }, []);

  const handleSearchDestination = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!searchQuery.trim()) return;

    setIsSearchingGeocode(true);
    try {
      const res = await api.get('/routes/geocode', { params: { q: searchQuery } });
      setCustomSearchResults(res.data || []);
    } catch (err) {
      console.error('Destination geocode search failed:', err);
    } finally {
      setIsSearchingGeocode(false);
    }
  };

  const handleSelectCustomDestination = (loc: any) => {
    const customHosp: Hospital = {
      id: `custom_${Date.now()}`,
      name: loc.displayName.split(',')[0],
      address: loc.displayName,
      latitude: loc.latitude,
      longitude: loc.longitude,
      availableBeds: 15
    };
    setSelectedHospital(customHosp);
    setCustomSearchResults([]);
  };

  const filteredPresetHospitals = hospitals.filter(
    (h) =>
      h.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      h.address.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm space-y-3">
      <div className="flex items-center justify-between">
        <label className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
          <Building2 className="h-4 w-4 text-emerald-600" />
          2. Destination ("Where to Go")
        </label>
        {selectedHospital && (
          <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
            Selected
          </span>
        )}
      </div>

      {/* Destination Search Input Form */}
      <form onSubmit={handleSearchDestination} className="flex gap-1.5">
        <div className="relative flex-1">
          <MapPin className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Type hospital, clinic, or address to go..."
            className="w-full rounded-xl border border-slate-200 pl-8 pr-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
          />
        </div>
        <button
          type="submit"
          disabled={isSearchingGeocode}
          className="rounded-xl bg-emerald-700 hover:bg-emerald-600 px-3 py-2 text-xs font-bold text-white shadow-sm flex items-center gap-1 transition"
        >
          {isSearchingGeocode ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Search className="h-3.5 w-3.5" />
          )}
          <span>Search</span>
        </button>
      </form>

      {/* Search results from external address search */}
      {customSearchResults.length > 0 && (
        <div className="space-y-1.5 rounded-xl border border-emerald-200 bg-emerald-50/50 p-2 max-h-40 overflow-y-auto">
          <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 block">
            Address Search Results (Click to select):
          </span>
          {customSearchResults.map((loc, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => handleSelectCustomDestination(loc)}
              className="w-full text-left rounded-lg p-2 text-xs font-medium text-slate-800 hover:bg-white hover:shadow-sm transition"
            >
              <div className="font-bold text-slate-900">{loc.displayName.split(',')[0]}</div>
              <div className="text-[10px] text-slate-500 truncate">{loc.displayName}</div>
            </button>
          ))}
        </div>
      )}

      {/* Confirmed Selection Banner */}
      {selectedHospital && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-2.5 text-xs space-y-0.5">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase text-emerald-700">Selected Destination:</span>
            <span className="font-mono text-[10px] text-emerald-800">
              {selectedHospital.latitude.toFixed(4)}, {selectedHospital.longitude.toFixed(4)}
            </span>
          </div>
          <span className="font-bold text-slate-900 block">{selectedHospital.name}</span>
          <span className="text-[11px] text-slate-600 block truncate">{selectedHospital.address}</span>
        </div>
      )}

      {/* Pre-configured Hospital Options */}
      <div className="space-y-1 pt-1">
        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
          Quick Preset Trauma Centers:
        </span>
        <div className="max-h-36 overflow-y-auto space-y-1.5 pr-1">
          {filteredPresetHospitals.map((hosp) => {
            const isSelected = selectedHospital?.id === hosp.id;
            return (
              <button
                key={hosp.id}
                type="button"
                onClick={() => setSelectedHospital(hosp)}
                className={`w-full text-left rounded-xl border p-2 transition flex items-start justify-between gap-2 ${
                  isSelected
                    ? 'border-emerald-500 bg-emerald-50/80 shadow-sm'
                    : 'border-slate-100 bg-slate-50/60 hover:bg-slate-100/80'
                }`}
              >
                <div>
                  <span className="text-xs font-bold text-slate-800 block">
                    {hosp.name}
                  </span>
                  <span className="text-[10px] text-slate-500 block truncate">
                    {hosp.address}
                  </span>
                  <div className="flex items-center gap-1.5 mt-1 text-[10px] text-emerald-700 font-semibold">
                    <Bed className="h-3 w-3" />
                    <span>{hosp.availableBeds} Emergency Beds</span>
                  </div>
                </div>
                {isSelected && (
                  <CheckCircle className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
