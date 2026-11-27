'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import AuthBackground from '@/components/AuthBackground';
import CookieNotice from '@/components/CookieNotice';
import { IdCard, Mail, Lock, Eye, EyeOff, Loader2 } from 'lucide-react';

export default function RegisterPage() {
  const router = useRouter();
  const [nisn, setNisn] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!nisn.trim() || !email.trim() || !password) {
      setError('NISN, email, dan password wajib diisi');
      return;
    }

    if (password.length < 6) {
      setError('Password minimal 6 karakter');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nisn: nisn.trim(),
          email: email.trim().toLowerCase(),
          password,
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Gagal mendaftar');
        setLoading(false);
        return;
      }

      const params = new URLSearchParams({
        email: email.trim().toLowerCase(),
        mode: 'register',
      });
      if (data.devOtp) {
        params.set('hint', data.devOtp);
      }
      router.push(`/verify-otp?${params.toString()}`);
    } catch {
      setError('Terjadi kesalahan jaringan');
      setLoading(false);
    }
  };

  return (
    <AuthBackground>
      <div className="rounded-2xl border border-gray-200 bg-white p-7 sm:p-9 shadow-xl">
        {/* School Logo Header */}
        <div className="flex flex-col items-center border-b border-gray-100 pb-6">
          <div className="relative h-16 w-16 overflow-hidden rounded-full border-2 border-gray-200 bg-gray-50 p-1 shadow-sm">
            <Image
              src="/logo.jpg"
              alt="Logo SMKN 12 Malang"
              fill
              className="object-contain rounded-full"
            />
          </div>
          <p className="mt-3 text-xs font-bold tracking-[0.2em] text-gray-700 uppercase">
            SMKN 12 MALANG
          </p>
        </div>

        {/* Form Content */}
        <div className="mt-6">
          <h2 className="text-lg font-bold text-gray-900">Daftar menggunakan akun:</h2>

          {error && (
            <div className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={handleRegister} className="mt-4 space-y-3.5">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                NISN
              </label>
              <div className="relative">
                <IdCard className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  value={nisn}
                  onChange={(e) => setNisn(e.target.value)}
                  placeholder="Contoh: 0061234567"
                  required
                  className="w-full rounded-xl border border-gray-300 bg-gray-50 pl-10 pr-4 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 focus:border-gray-700 focus:bg-white focus:outline-none transition-colors"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                Email
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@gmail.com"
                  required
                  className="w-full rounded-xl border border-gray-300 bg-gray-50 pl-10 pr-4 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 focus:border-gray-700 focus:bg-white focus:outline-none transition-colors"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimal 6 karakter"
                  required
                  className="w-full rounded-xl border border-gray-300 bg-gray-50 pl-10 pr-10 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 focus:border-gray-700 focus:bg-white focus:outline-none transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 cursor-pointer"
                  aria-label="Toggle password"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-gray-800 px-4 py-3 text-sm font-semibold text-white hover:bg-gray-900 active:scale-[0.99] transition-all cursor-pointer disabled:opacity-60"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Daftar'}
            </button>
          </form>

          <p className="mt-3 text-xs leading-relaxed text-gray-500">
            Setelah mendaftar, kode OTP akan dikirim ke email Anda untuk konfirmasi
            pendaftaran.
          </p>

          <p className="mt-4 text-sm text-gray-600">
            Sudah punya akun?{' '}
            <Link
              href="/login"
              className="font-semibold text-gray-900 underline underline-offset-2 hover:text-gray-700"
            >
              Masuk
            </Link>
          </p>

          <div className="mt-6 border-t border-gray-100 pt-4">
            <CookieNotice />
          </div>
        </div>
      </div>
    </AuthBackground>
  );
}
