'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '../../store/useAuthStore';
import { UserRole } from '@ambulane/shared';
import { api } from '../../lib/api';
import { Siren, Car, Lock, Mail, User, ArrowRight, Loader2, AlertCircle } from 'lucide-react';

export default function RegisterPage() {
  const router = useRouter();
  const { demoLogin } = useAuthStore();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>(UserRole.NORMAL_USER);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      const res = await api.post('/auth/register', {
        name,
        email,
        password,
        role
      });

      const { user, token } = res.data;
      localStorage.setItem('ambulane_token', token);
      localStorage.setItem('ambulane_user', JSON.stringify(user));
      useAuthStore.setState({ user, token });

      if (role === UserRole.AMBULANCE_DRIVER) {
        router.push('/driver');
      } else {
        router.push('/user');
      }
    } catch (err: any) {
      setError(err.response?.data?.error || 'Registration failed.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex min-h-[calc(100vh-65px)] items-center justify-center p-4">
      <div className="w-full max-w-md rounded-3xl border border-slate-200/80 bg-white p-6 sm:p-8 shadow-xl space-y-6">
        <div className="text-center space-y-2">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-navy-950 text-white shadow-md">
            <User className="h-6 w-6" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-navy-950">
            Create an Account
          </h1>
          <p className="text-xs text-slate-500">
            Join the Smart Ambulance Emergency Network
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
            <label className="text-xs font-semibold text-slate-700">Full Name</label>
            <div className="relative">
              <User className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Alex Rivera"
                className="w-full rounded-xl border border-slate-200 pl-9 pr-3 py-2.5 text-xs focus:border-navy-900 focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700">Email Address</label>
            <div className="relative">
              <Mail className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="alex@example.org"
                className="w-full rounded-xl border border-slate-200 pl-9 pr-3 py-2.5 text-xs focus:border-navy-900 focus:outline-none"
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
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                className="w-full rounded-xl border border-slate-200 pl-9 pr-3 py-2.5 text-xs focus:border-navy-900 focus:outline-none"
              />
            </div>
          </div>

          {/* Role Selection */}
          <div className="space-y-1.5 pt-1">
            <label className="text-xs font-semibold text-slate-700">Select Role</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setRole(UserRole.NORMAL_USER)}
                className={`p-3 rounded-xl border text-left transition ${
                  role === UserRole.NORMAL_USER
                    ? 'border-blue-500 bg-blue-50/70 text-blue-900 font-bold'
                    : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                <Car className="h-4 w-4 mb-1 text-blue-600" />
                <span className="block text-xs">Road User</span>
                <span className="block text-[10px] text-slate-500 font-normal mt-0.5">
                  Receives alerts
                </span>
              </button>

              <button
                type="button"
                onClick={() => setRole(UserRole.AMBULANCE_DRIVER)}
                className={`p-3 rounded-xl border text-left transition ${
                  role === UserRole.AMBULANCE_DRIVER
                    ? 'border-red-500 bg-red-50/70 text-red-900 font-bold'
                    : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                <Siren className="h-4 w-4 mb-1 text-red-600" />
                <span className="block text-xs">Ambulance Driver</span>
                <span className="block text-[10px] text-slate-500 font-normal mt-0.5">
                  Broadcasts alerts
                </span>
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full flex items-center justify-center gap-2 rounded-xl bg-navy-900 hover:bg-navy-800 text-white font-bold p-3 text-xs shadow-md transition active:scale-95 disabled:opacity-50"
          >
            {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />}
            Register & Continue
          </button>
        </form>

        <p className="text-center text-xs text-slate-500">
          Already have an account?{' '}
          <Link href="/login" className="font-semibold text-navy-900 hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
