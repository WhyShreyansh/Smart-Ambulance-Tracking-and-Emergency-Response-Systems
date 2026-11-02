'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '../store/useAuthStore';
import { UserRole } from '@ambulane/shared';
import {
  Siren,
  Car,
  Volume2,
  VolumeX,
  LogOut,
  PlayCircle,
  ShieldAlert,
  Menu,
  X
} from 'lucide-react';
import { getAudioMuted, setAudioMuted } from '../lib/audio';

export default function Navbar() {
  const router = useRouter();
  const { user, logout, demoLogin } = useAuthStore();
  const [muted, setMutedState] = useState(getAudioMuted());
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const toggleMute = () => {
    const next = !muted;
    setAudioMuted(next);
    setMutedState(next);
  };

  const handleRoleSwitch = async (role: UserRole) => {
    await demoLogin(role);
    if (role === UserRole.AMBULANCE_DRIVER) {
      router.push('/driver');
    } else {
      router.push('/user');
    }
    setMobileMenuOpen(false);
  };

  return (
    <nav className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/95 backdrop-blur-md shadow-sm">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
        {/* Brand */}
        <Link href="/" className="flex items-center gap-3 group">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emergency-600 text-white shadow-md transition-transform group-hover:scale-105">
            <Siren className="h-5 w-5 animate-pulse" />
          </div>
          <div>
            <span className="text-base font-bold tracking-tight text-navy-900 sm:text-lg flex items-center gap-1.5">
              AmbuLane <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-emergency-50 text-emergency-600 border border-emergency-100">PRO</span>
            </span>
            <p className="hidden text-[11px] text-slate-500 sm:block">
              Emergency Mobility & Road Clearance System
            </p>
          </div>
        </Link>

        {/* Center / Navigation Links */}
        <div className="hidden items-center gap-2 md:flex">
          <Link
            href="/driver"
            className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-colors"
          >
            <Siren className="h-4 w-4 text-emergency-600" />
            Driver Console
          </Link>
          <Link
            href="/user"
            className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-colors"
          >
            <Car className="h-4 w-4 text-blue-600" />
            Road User Console
          </Link>
          <Link
            href="/demo"
            className="flex items-center gap-1.5 rounded-lg bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 border border-amber-200/60 hover:bg-amber-100 transition-colors"
          >
            <PlayCircle className="h-4 w-4 text-amber-600" />
            Interactive Demo Mode
          </Link>
        </div>

        {/* Right Side: Role Badge, Quick Switcher, Controls */}
        <div className="flex items-center gap-3">
          {/* Audio Alert Toggle */}
          <button
            onClick={toggleMute}
            title={muted ? 'Unmute alert sirens' : 'Mute alert sirens'}
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition"
          >
            {muted ? <VolumeX className="h-4 w-4 text-slate-400" /> : <Volume2 className="h-4 w-4 text-emerald-600" />}
          </button>

          {user ? (
            <div className="flex items-center gap-2">
              <span
                className={`hidden sm:inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${
                  user.role === UserRole.AMBULANCE_DRIVER
                    ? 'bg-red-100 text-red-700 border border-red-200'
                    : 'bg-blue-100 text-blue-700 border border-blue-200'
                }`}
              >
                {user.role === UserRole.AMBULANCE_DRIVER ? '🚑 Ambulance Driver' : '🚗 Road User'}
              </span>

              {/* Demo Switcher Pill */}
              <div className="hidden lg:flex items-center bg-slate-100 rounded-lg p-0.5 text-xs">
                <button
                  onClick={() => handleRoleSwitch(UserRole.AMBULANCE_DRIVER)}
                  className={`px-2 py-1 rounded-md transition ${
                    user.role === UserRole.AMBULANCE_DRIVER
                      ? 'bg-white shadow text-red-700 font-semibold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Switch to Driver
                </button>
                <button
                  onClick={() => handleRoleSwitch(UserRole.NORMAL_USER)}
                  className={`px-2 py-1 rounded-md transition ${
                    user.role === UserRole.NORMAL_USER
                      ? 'bg-white shadow text-blue-700 font-semibold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Switch to User
                </button>
              </div>

              <button
                onClick={logout}
                title="Sign out"
                className="flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Sign Out</span>
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                href="/login"
                className="rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition"
              >
                Sign In
              </Link>
              <Link
                href="/register"
                className="rounded-lg bg-navy-900 px-3 py-1.5 text-xs font-semibold text-white shadow hover:bg-navy-800 transition"
              >
                Register
              </Link>
            </div>
          )}

          {/* Mobile hamburger */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden rounded-lg p-2 text-slate-600 hover:bg-slate-100"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-3 md:hidden space-y-2">
          <Link
            href="/driver"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center gap-2 rounded-lg p-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <Siren className="h-4 w-4 text-emergency-600" />
            Ambulance Driver Console
          </Link>
          <Link
            href="/user"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center gap-2 rounded-lg p-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <Car className="h-4 w-4 text-blue-600" />
            Normal Road User Console
          </Link>
          <Link
            href="/demo"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center gap-2 rounded-lg p-2 text-sm font-semibold text-amber-800 bg-amber-50"
          >
            <PlayCircle className="h-4 w-4 text-amber-600" />
            Interactive Demo Mode
          </Link>
          <div className="pt-2 border-t border-slate-100 flex gap-2">
            <button
              onClick={() => handleRoleSwitch(UserRole.AMBULANCE_DRIVER)}
              className="flex-1 rounded bg-red-50 p-2 text-xs font-semibold text-red-700"
            >
              Log in as Driver
            </button>
            <button
              onClick={() => handleRoleSwitch(UserRole.NORMAL_USER)}
              className="flex-1 rounded bg-blue-50 p-2 text-xs font-semibold text-blue-700"
            >
              Log in as Road User
            </button>
          </div>
        </div>
      )}
    </nav>
  );
}
