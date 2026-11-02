'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '../../store/useAuthStore';
import { useAlertStore } from '../../store/useAlertStore';
import { UserRole, Coordinates } from '@ambulane/shared';
import LeafletMap from '../../components/Map/LeafletMap';
import UserStatusPanel from '../../components/User/UserStatusPanel';
import SafetyDisclaimer from '../../components/Common/SafetyDisclaimer';
import { DEFAULT_INDIA_CENTER, IndianCityPreset } from '../../lib/indianCities';
import {
  Car,
  ShieldCheck,
  Siren,
  Bell,
  MapPin,
  CheckCircle2,
  AlertTriangle
} from 'lucide-react';

export default function UserDashboardPage() {
  const router = useRouter();
  const { user, isLoading } = useAuthStore();
  const {
    userLocation,
    currentAlert,
    hasAcknowledged,
    expiredNotice,
    setUserLocation
  } = useAlertStore();

  const [userDestination, setUserDestination] = useState<Coordinates | null>(null);
  const [destinationAddress, setDestinationAddress] = useState<string>('');

  useEffect(() => {
    if (!isLoading && !user) {
      router.push('/login?role=user');
    }
  }, [user, isLoading, router]);

  // Set default initial location along New Delhi AIIMS Emergency Corridor
  useEffect(() => {
    if (!userLocation) {
      setUserLocation({ latitude: 28.5840, longitude: 77.2118 });
    }
  }, [userLocation, setUserLocation]);

  const mapCenter: [number, number] = userLocation
    ? [userLocation.latitude, userLocation.longitude]
    : DEFAULT_INDIA_CENTER;

  return (
    <div className="flex h-[calc(100vh-65px)] flex-col lg:flex-row overflow-hidden bg-slate-100">
      {/* Left Sidebar: Normal User Monitoring Panel */}
      <aside className="w-full lg:w-[420px] lg:shrink-0 flex flex-col border-r border-slate-200 bg-white overflow-y-auto z-20 shadow-md">
        <div className="border-b border-slate-100 p-4 bg-slate-50/70">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white shadow-md">
              <Car className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-sm font-bold text-slate-900 leading-tight">
                Road User Safety Console
              </h1>
              <p className="text-[11px] text-slate-500">
                Driver: <span className="font-semibold text-slate-700">{user?.name || 'Commuter'}</span>
              </p>
            </div>
          </div>
        </div>

        <div className="p-4 space-y-4 flex-1">
          {/* Active Emergency Alert Summary card in sidebar if alert active */}
          {currentAlert && (
            <div className="rounded-2xl border-2 border-red-500 bg-red-50 p-4 space-y-2.5 animate-pulseGlow">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Siren className="h-5 w-5 text-red-600 animate-bounce" />
                  <span className="text-xs font-black text-red-700 uppercase tracking-wider">
                    Ambulance Approaching!
                  </span>
                </div>
                <span className="rounded-full bg-red-600 text-white text-[10px] font-bold px-2 py-0.5">
                  {currentAlert.distanceMeters}m
                </span>
              </div>
              <p className="text-xs font-semibold text-red-950">
                {currentAlert.laneInstruction}
              </p>
              <div className="text-[11px] text-slate-600 border-t border-red-200/60 pt-2 flex justify-between">
                <span>Unit: {currentAlert.vehicleNumber}</span>
                <span>Dir: {currentAlert.directionText}</span>
              </div>
            </div>
          )}

          {/* User Presence & GPS Control */}
          <UserStatusPanel
            userDestination={userDestination}
            setUserDestination={(coords, addr) => {
              setUserDestination(coords);
              if (addr) setDestinationAddress(addr);
            }}
            destinationAddress={destinationAddress}
          />

          {/* Safety Disclaimer */}
          <SafetyDisclaimer />
        </div>
      </aside>

      {/* Main Interactive Map Area */}
      <main className="relative flex-1 h-[45vh] lg:h-full">
        <LeafletMap
          center={mapCenter}
          zoom={15}
          userLocation={userLocation}
          userDestination={userDestination}
          ambulanceLocation={
            currentAlert
              ? currentAlert.ambulanceLocation
              : null
          }
          isEmergencyActive={!!currentAlert}
          onCitySelect={(city: IndianCityPreset) => {
            setUserLocation(city.testUserAhead);
          }}
          onMapClick={(coords) => setUserLocation(coords)}
          className="h-full w-full"
        />

        {/* Map Header Floating Overlay */}
        <div className="absolute top-16 left-4 sm:top-16 sm:left-4 z-[400] flex items-center gap-2 rounded-xl bg-white/95 px-3 py-1.5 shadow-md backdrop-blur-md border border-slate-200/80 text-[11px] font-semibold text-slate-800">
          <span className="flex h-2 w-2 rounded-full bg-blue-600 animate-pulse" />
          <span>Click on map to reposition or pick a metro above</span>
        </div>
      </main>
    </div>
  );
}
