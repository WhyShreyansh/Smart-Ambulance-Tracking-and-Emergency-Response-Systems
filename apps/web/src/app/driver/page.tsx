'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '../../store/useAuthStore';
import { useTripStore } from '../../store/useTripStore';
import { UserRole } from '@ambulane/shared';
import LeafletMap from '../../components/Map/LeafletMap';
import LocationInputPanel from '../../components/Driver/LocationInputPanel';
import HospitalSelector from '../../components/Driver/HospitalSelector';
import TripControls from '../../components/Driver/TripControls';
import EmergencyAlertButton from '../../components/Driver/EmergencyAlertButton';
import TripSimulatorBar from '../../components/Driver/TripSimulatorBar';
import {
  Siren,
  History,
  ShieldCheck,
  MapPin,
  Clock,
  Radio,
  Layers,
  ChevronRight,
  X
} from 'lucide-react';
import { DEFAULT_INDIA_CENTER, IndianCityPreset } from '../../lib/indianCities';

export default function DriverDashboardPage() {
  const router = useRouter();
  const { user, isLoading } = useAuthStore();
  const {
    activeTrip,
    startCoords,
    setStartCoords,
    selectedHospital,
    setSelectedHospital,
    calculatedRoute,
    isEmergencyActive,
    currentAmbulanceCoord,
    history,
    fetchTripHistory
  } = useTripStore();

  const [showHistoryModal, setShowHistoryModal] = useState(false);

  useEffect(() => {
    if (!isLoading && (!user || user.role !== UserRole.AMBULANCE_DRIVER)) {
      router.push('/login?role=driver');
    }
  }, [user, isLoading, router]);

  useEffect(() => {
    fetchTripHistory();
  }, [fetchTripHistory]);

  // Default initial start to New Delhi AIIMS corridor if none selected
  useEffect(() => {
    if (!startCoords && !activeTrip) {
      setStartCoords(
        { latitude: 28.5870, longitude: 77.2120 },
        'Safdarjung / Jor Bagh, Sri Aurobindo Marg, New Delhi'
      );
    }
  }, [startCoords, activeTrip, setStartCoords]);

  const mapCenter: [number, number] = currentAmbulanceCoord
    ? [currentAmbulanceCoord.latitude, currentAmbulanceCoord.longitude]
    : startCoords
    ? [startCoords.latitude, startCoords.longitude]
    : selectedHospital
    ? [selectedHospital.latitude, selectedHospital.longitude]
    : DEFAULT_INDIA_CENTER;

  const mapPolyline = activeTrip?.routePolyline || calculatedRoute?.coordinates;

  return (
    <div className="flex h-[calc(100vh-65px)] flex-col lg:flex-row overflow-hidden bg-slate-100">
      {/* Left Sidebar: Controls & Dispatch Panel */}
      <aside className="w-full lg:w-[460px] lg:shrink-0 flex flex-col border-r border-slate-200 bg-white overflow-y-auto z-20 shadow-md">
        {/* Top Status Banner */}
        <div className="border-b border-slate-100 p-4 bg-slate-50/70">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-red-600 text-white shadow-md">
                <Siren className="h-5 w-5" />
              </div>
              <div>
                <h1 className="text-sm font-bold text-slate-900 leading-tight">
                  Emergency Ambulance Console
                </h1>
                <p className="text-[11px] text-slate-500">
                  Unit: <span className="font-semibold text-slate-700">AMB-911-RESCUE</span>
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowHistoryModal(true)}
              className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition"
            >
              <History className="h-3.5 w-3.5 text-slate-500" />
              History
            </button>
          </div>
        </div>

        {/* Form & Controls Container */}
        <div className="p-4 space-y-4 flex-1">
          {/* Step 1: Start Location */}
          {!activeTrip && <LocationInputPanel />}

          {/* Step 2: Destination Hospital */}
          {!activeTrip && <HospitalSelector />}

          {/* Step 3: Route & Trip Dispatch Controls */}
          <TripControls />

          {/* Step 4: Big Emergency Alert Action Button */}
          <EmergencyAlertButton />

          {/* Step 5: Real-time Movement Simulator */}
          {(activeTrip || calculatedRoute) && <TripSimulatorBar />}
        </div>
      </aside>

      {/* Main Interactive Map Area */}
      <main className="relative flex-1 h-[45vh] lg:h-full">
        <LeafletMap
          center={mapCenter}
          zoom={14}
          ambulanceLocation={currentAmbulanceCoord || startCoords}
          hospitalLocation={
            selectedHospital
              ? { latitude: selectedHospital.latitude, longitude: selectedHospital.longitude }
              : activeTrip
              ? { latitude: activeTrip.destinationLatitude, longitude: activeTrip.destinationLongitude }
              : null
          }
          routePolyline={mapPolyline}
          isEmergencyActive={isEmergencyActive}
          otherUsers={[
            { id: 'sim-1', name: 'Sarah (Aurobindo Marg ~250m)', latitude: 28.5840, longitude: 77.2118, isAlerted: isEmergencyActive, isSimulated: true },
            { id: 'sim-2', name: 'Marcus (Green Park ~700m)', latitude: 28.5790, longitude: 77.2105, isAlerted: false, isSimulated: true },
            { id: 'sim-3', name: 'Elena (Lodhi Colony - Off Route)', latitude: 28.5870, longitude: 77.2250, isAlerted: false, isSimulated: true }
          ]}
          onCitySelect={(city: IndianCityPreset) => {
            if (activeTrip) return;
            setStartCoords(
              { latitude: city.origin.latitude, longitude: city.origin.longitude },
              city.origin.name
            );
            setSelectedHospital({
              id: `hosp_${city.id}`,
              name: city.destinationHospital.name,
              address: city.destinationHospital.address,
              latitude: city.destinationHospital.latitude,
              longitude: city.destinationHospital.longitude,
              emergencyPhone: city.destinationHospital.emergencyPhone,
              availableBeds: city.destinationHospital.availableBeds
            });
          }}
          onMapClick={(coords) => {
            if (activeTrip) return;
            if (!startCoords) {
              setStartCoords(coords, `Origin Pin (${coords.latitude.toFixed(4)}, ${coords.longitude.toFixed(4)})`);
            } else if (!selectedHospital) {
              setSelectedHospital({
                id: `map_pin_${Date.now()}`,
                name: 'Pinned Destination',
                address: `Custom Pin (${coords.latitude.toFixed(4)}, ${coords.longitude.toFixed(4)})`,
                latitude: coords.latitude,
                longitude: coords.longitude,
                availableBeds: 12
              });
            }
          }}
          className="h-full w-full"
        />

        {/* Map Floating Status Pill (Top-Center on mobile, next to buttons on desktop) */}
        <div className="absolute top-16 left-4 sm:top-16 sm:left-4 z-[400] flex items-center gap-2 rounded-xl bg-white/95 px-3 py-1.5 shadow-md backdrop-blur-md border border-slate-200/80 text-[11px] font-semibold text-slate-800">
          <span className="flex h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
          <span>India Emergency Corridor Active</span>
        </div>
      </main>

      {/* Trip History Modal */}
      {showHistoryModal && (
        <div className="fixed inset-0 z-[1200] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl space-y-4 max-h-[80vh] flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <History className="h-5 w-5 text-slate-600" />
                <h3 className="text-base font-bold text-slate-900">Previous Emergency Trips</h3>
              </div>
              <button
                onClick={() => setShowHistoryModal(false)}
                className="rounded-lg p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="overflow-y-auto flex-1 space-y-2 pr-1">
              {history.length === 0 ? (
                <p className="text-xs text-slate-500 text-center py-6">No previous trips recorded.</p>
              ) : (
                history.map((trip) => (
                  <div
                    key={trip.id}
                    className="rounded-2xl border border-slate-100 bg-slate-50 p-3.5 space-y-1.5 text-xs"
                  >
                    <div className="flex justify-between items-start">
                      <span className="font-bold text-slate-800 text-sm">
                        {trip.destinationName}
                      </span>
                      <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                        {trip.status}
                      </span>
                    </div>
                    <div className="text-slate-500 text-[11px]">
                      From: {trip.startAddress || 'Origin'}
                    </div>
                    <div className="flex justify-between text-slate-600 pt-1 text-[11px] border-t border-slate-200/60">
                      <span>Distance: {(trip.distanceMeters / 1000).toFixed(1)} km</span>
                      <span>{new Date(trip.createdAt).toLocaleString()}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
