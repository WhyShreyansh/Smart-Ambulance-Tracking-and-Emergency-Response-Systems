'use client';

import React, { useState, useEffect } from 'react';
import { useTripStore } from '../../store/useTripStore';
import { Hospital } from '@ambulane/shared';
import { Building2, Bed, Search, CheckCircle } from 'lucide-react';
import { api } from '../../lib/api';

export default function HospitalSelector() {
  const { selectedHospital, setSelectedHospital } = useTripStore();
  const [hospitals, setHospitals] = useState<Hospital[]>([]);
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    setIsLoading(true);
    api
      .get('/hospitals')
      .then((res) => setHospitals(res.data))
      .catch((err) => console.error('Failed to load hospitals:', err))
      .finally(() => setIsLoading(false));
  }, []);

  const filteredHospitals = hospitals.filter(
    (h) =>
      h.name.toLowerCase().includes(search.toLowerCase()) ||
      h.address.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm space-y-3">
      <div className="flex items-center justify-between">
        <label className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
          <Building2 className="h-4 w-4 text-emerald-600" />
          2. Destination Hospital
        </label>
        {selectedHospital && (
          <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
            Selected
          </span>
        )}
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Filter hospitals by name or street..."
          className="w-full rounded-xl border border-slate-200 pl-8 pr-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
        />
      </div>

      <div className="max-h-48 overflow-y-auto space-y-2 pr-1">
        {filteredHospitals.map((hosp) => {
          const isSelected = selectedHospital?.id === hosp.id;
          return (
            <button
              key={hosp.id}
              type="button"
              onClick={() => setSelectedHospital(hosp)}
              className={`w-full text-left rounded-xl border p-2.5 transition flex items-start justify-between gap-2 ${
                isSelected
                  ? 'border-emerald-500 bg-emerald-50/70 shadow-sm'
                  : 'border-slate-100 bg-slate-50/60 hover:bg-slate-100/80'
              }`}
            >
              <div>
                <span className="text-xs font-bold text-slate-800 block">
                  {hosp.name}
                </span>
                <span className="text-[11px] text-slate-500 block truncate mt-0.5">
                  {hosp.address}
                </span>
                <div className="flex items-center gap-2 mt-1.5 text-[10px] text-slate-600">
                  <span className="flex items-center gap-1 font-semibold text-emerald-700">
                    <Bed className="h-3 w-3 text-emerald-600" />
                    {hosp.availableBeds} Emergency Beds
                  </span>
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
  );
}
