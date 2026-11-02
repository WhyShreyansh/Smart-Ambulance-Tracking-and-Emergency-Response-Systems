'use client';

import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '../store/useAuthStore';
import { UserRole } from '@ambulane/shared';
import LeafletMap from '../components/Map/LeafletMap';
import SafetyDisclaimer from '../components/Common/SafetyDisclaimer';
import {
  Siren,
  Car,
  Radio,
  MapPin,
  ShieldCheck,
  ArrowRight,
  Route,
  Activity,
  Compass
} from 'lucide-react';

export default function LandingPage() {
  const router = useRouter();
  const { demoLogin } = useAuthStore();

  const handleContinueAsDriver = async () => {
    await demoLogin(UserRole.AMBULANCE_DRIVER);
    router.push('/driver');
  };

  const handleContinueAsUser = async () => {
    await demoLogin(UserRole.NORMAL_USER);
    router.push('/user');
  };

  // Sample route preview for landing hero (New Delhi AIIMS Emergency Corridor)
  const samplePolyline: [number, number][] = [
    [28.5870, 77.2120],
    [28.5840, 77.2118],
    [28.5790, 77.2105],
    [28.5730, 77.2085],
    [28.5672, 77.2096]
  ];

  return (
    <div className="min-h-screen bg-slate-50 selection:bg-red-500 selection:text-white">
      {/* Hero Section */}
      <section className="relative overflow-hidden py-16 lg:py-24 border-b border-slate-200/80 bg-gradient-to-b from-white to-slate-50">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
            
            {/* Left Column: Headlines & Dual CTAs */}
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-red-200 bg-red-50 px-3.5 py-1.5 text-xs font-semibold text-red-700">
                <span className="flex h-2 w-2 rounded-full bg-red-600 animate-ping"></span>
                Real-Time Road Alert & Emergency Corridor Platform
              </div>

              <h1 className="text-4xl font-black tracking-tight text-navy-950 sm:text-5xl lg:text-6xl leading-[1.1]">
                Help Ambulances <br />
                <span className="text-emergency-600">Move Faster.</span>
              </h1>

              <p className="text-base sm:text-lg text-slate-600 max-w-2xl leading-relaxed">
                Every second matters in critical care. Our intelligent geospatial platform delivers proactive, route-aware notifications to road users within 300 metres—giving drivers early warning and lane-clearance guidance before sirens even come into earshot.
              </p>

              {/* Dual Role CTAs */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <button
                  type="button"
                  onClick={handleContinueAsDriver}
                  className="group flex flex-col items-start p-5 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white shadow-xl transition-all hover:-translate-y-0.5 active:translate-y-0 text-left border border-slate-800"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emergency-600 text-white mb-3 shadow-md group-hover:scale-105 transition-transform">
                    <Siren className="h-5 w-5" />
                  </div>
                  <span className="text-base font-bold flex items-center gap-1.5">
                    Continue as Driver <ArrowRight className="h-4 w-4 text-emergency-400 group-hover:translate-x-1 transition-transform" />
                  </span>
                  <span className="text-xs text-slate-400 mt-1">
                    Select route, broadcast live alerts, and monitor corridor clearance.
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleContinueAsUser}
                  className="group flex flex-col items-start p-5 rounded-2xl bg-white hover:bg-slate-50 text-slate-900 shadow-md border border-slate-200 transition-all hover:-translate-y-0.5 active:translate-y-0 text-left"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-100 text-blue-600 mb-3 group-hover:scale-105 transition-transform">
                    <Car className="h-5 w-5" />
                  </div>
                  <span className="text-base font-bold text-navy-950 flex items-center gap-1.5">
                    Continue as Road User <ArrowRight className="h-4 w-4 text-blue-600 group-hover:translate-x-1 transition-transform" />
                  </span>
                  <span className="text-xs text-slate-500 mt-1">
                    Receive approach alerts, distance countdowns, and safe maneuver tips.
                  </span>
                </button>
              </div>

              {/* Interactive Demo CTA link */}
              <div className="flex items-center gap-4 text-xs text-slate-600 pt-1">
                <span>Want a guided walkthrough?</span>
                <Link
                  href="/demo"
                  className="font-bold text-amber-700 hover:text-amber-800 underline underline-offset-4 flex items-center gap-1"
                >
                  Launch Interactive Demo Mode →
                </Link>
              </div>
            </div>

            {/* Right Column: Live Map Preview */}
            <div className="lg:col-span-5">
              <div className="relative rounded-3xl border border-slate-200/80 bg-white p-3 shadow-2xl overflow-hidden">
                <div className="flex items-center justify-between pb-3 px-2 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <span className="flex h-2.5 w-2.5 rounded-full bg-red-500 animate-pulse"></span>
                    <span className="text-xs font-bold text-slate-800">
                      Active Emergency Corridor (300m)
                    </span>
                  </div>
                  <span className="text-[11px] font-semibold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">
                    Live Simulator Preview
                  </span>
                </div>

                <div className="h-80 w-full rounded-2xl overflow-hidden mt-2 relative">
                  <LeafletMap
                    center={[28.5780, 77.2105]}
                    zoom={14}
                    ambulanceLocation={{ latitude: 28.5840, longitude: 77.2118 }}
                    hospitalLocation={{ latitude: 28.5672, longitude: 77.2096 }}
                    routePolyline={samplePolyline}
                    isEmergencyActive={true}
                    otherUsers={[
                      { id: '1', name: 'Sarah (Aurobindo Marg)', latitude: 28.5810, longitude: 77.2110, isAlerted: true },
                      { id: '2', name: 'Marcus (Green Park)', latitude: 28.5750, longitude: 77.2095, isAlerted: false }
                    ]}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section className="py-16 lg:py-20 bg-white border-b border-slate-200/80">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="text-center max-w-3xl mx-auto space-y-3">
            <span className="text-xs font-bold uppercase tracking-wider text-emergency-600">
              Coordinated Mobility Architecture
            </span>
            <h2 className="text-3xl font-extrabold text-navy-950 sm:text-4xl">
              How the Emergency Mobility Platform Works
            </h2>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              Eliminating traffic delays for emergency vehicles through intelligent route corridor projection and instant WebSocket broadcasts.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* Step 1 */}
            <div className="rounded-2xl border border-slate-200/80 bg-slate-50/60 p-6 shadow-sm space-y-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-red-100 text-red-600 font-black text-lg">
                1
              </div>
              <h3 className="text-base font-bold text-navy-950">
                Route Selection & Trip Dispatch
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                The ambulance driver sets origin via GPS or address search, selects the destination emergency hospital, and initiates the trip with a computed road polyline.
              </p>
            </div>

            {/* Step 2 */}
            <div className="rounded-2xl border border-slate-200/80 bg-slate-50/60 p-6 shadow-sm space-y-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 text-amber-700 font-black text-lg">
                2
              </div>
              <h3 className="text-base font-bold text-navy-950">
                Geospatial Corridor Targeting
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                The backend geospatial engine filters users within a 300m threshold ahead along the route corridor—excluding vehicles behind the ambulance or on unrelated parallel roads.
              </p>
            </div>

            {/* Step 3 */}
            <div className="rounded-2xl border border-slate-200/80 bg-slate-50/60 p-6 shadow-sm space-y-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700 font-black text-lg">
                3
              </div>
              <h3 className="text-base font-bold text-navy-950">
                Instant Alerts & Safe Expiry
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Nearby drivers receive immediate audio/visual alert cards displaying approaching distance and safe lane clearance directions. Once passed, the alert expires safely.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Safety Disclaimer Section */}
      <section className="py-12 bg-slate-100/60">
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <SafetyDisclaimer />
        </div>
      </section>
    </div>
  );
}
