'use client';

import React, { useState, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuthStore } from '../../store/useAuthStore';
import { UserRole } from '@ambulane/shared';
import { Siren, Car, Lock, Mail, ArrowRight, Loader2, AlertCircle } from 'lucide-react';

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const roleHint = searchParams.get('role');

  const { login, demoLogin, isLoading, error, clearError } = useAuthStore();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearError();
    const success = await login(email, password);
    if (success) {
      const user = useAuthStore.getState().user;
      if (user?.role === UserRole.AMBULANCE_DRIVER) {
        router.push('/driver');
      } else {
        router.push('/user');
      }
    }
  };

  const handleDemo = async (role: UserRole) => {
    clearError();
    const success = await demoLogin(role);
    if (success) {
      if (role === UserRole.AMBULANCE_DRIVER) {
        router.push('/driver');
      } else {
        router.push('/user');
      }
    }
  };

  return (
    <div className="flex min-h-[calc(100vh-65px)] items-center justify-center p-4">
      <div className="w-full max-w-md rounded-3xl border border-slate-200/80 bg-white p-6 sm:p-8 shadow-xl space-y-6">
        <div className="text-center space-y-2">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emergency-600 text-white shadow-md">
            <Siren className="h-6 w-6" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-navy-950">
            Sign In to AmbuLane
          </h1>
          <p className="text-xs text-slate-500">
            Access the Emergency Mobility & Alert Network
          </p>
        </div>

        {error && (
          <div className="flex items-center gap-2 rounded-xl bg-red-50 p-3 text-xs text-red-700 border border-red-200">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700">Email Address</label>
            <div className="relative">
              <Mail className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="driver@ambulance.org"
                className="w-full rounded-xl border border-slate-200 pl-9 pr-3 py-2.5 text-xs focus:border-emergency-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700">Password</label>
            <div className="relative">
              <Lock className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-slate-200 pl-9 pr-3 py-2.5 text-xs focus:border-emergency-500 focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full flex items-center justify-center gap-2 rounded-xl bg-navy-900 hover:bg-navy-800 text-white font-bold p-3 text-xs shadow-md transition active:scale-95 disabled:opacity-50"
          >
            {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />}
            Sign In
          </button>
        </form>

        {/* 1-Click Demo Login Shortcuts */}
        <div className="space-y-2 pt-2 border-t border-slate-100">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 text-center block">
            Or One-Click Demo Access
          </span>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => handleDemo(UserRole.AMBULANCE_DRIVER)}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-red-200 bg-red-50/70 p-2.5 text-xs font-semibold text-red-700 hover:bg-red-100/70 transition"
            >
              <Siren className="h-3.5 w-3.5" />
              Demo Driver
            </button>
            <button
              type="button"
              onClick={() => handleDemo(UserRole.NORMAL_USER)}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50/70 p-2.5 text-xs font-semibold text-blue-700 hover:bg-blue-100/70 transition"
            >
              <Car className="h-3.5 w-3.5" />
              Demo User
            </button>
          </div>
        </div>

        <p className="text-center text-xs text-slate-500">
          Don't have an account?{' '}
          <Link href="/register" className="font-semibold text-navy-900 hover:underline">
            Register here
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-xs text-slate-500">Loading Login...</div>}>
      <LoginForm />
    </Suspense>
  );
}
