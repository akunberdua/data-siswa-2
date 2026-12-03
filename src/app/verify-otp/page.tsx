'use client';

import React, { useState, useEffect, useRef, Suspense } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter, useSearchParams } from 'next/navigation';
import { signIn } from 'next-auth/react';
import AuthBackground from '@/components/AuthBackground';
import { Loader2, CheckCircle2 } from 'lucide-react';

function VerifyOTPContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const email = searchParams.get('email') || '';
  const devHint = searchParams.get('hint') || '';

  const [digits, setDigits] = useState<string[]>(['', '', '', '', '', '']);
  const [countdown, setCountdown] = useState(59);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [hintCode, setHintCode] = useState(devHint);

  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    if (countdown <= 0) return;
    const timer = setInterval(() => {
      setCountdown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [countdown]);

  const handleChange = (index: number, value: string) => {
    const clean = value.replace(/\D/g, '');
    if (!clean) {
      const updated = [...digits];
      updated[index] = '';
      setDigits(updated);
      return;
    }

    if (clean.length > 1) {
      const pasted = clean.slice(0, 6).split('');
      const updated = [...digits];
      pasted.forEach((char, i) => {
        if (index + i < 6) updated[index + i] = char;
      });
      setDigits(updated);
      const nextIdx = Math.min(index + pasted.length, 5);
      inputRefs.current[nextIdx]?.focus();
      return;
    }

    const updated = [...digits];
    updated[index] = clean;
    setDigits(updated);
    if (index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const code = digits.join('');

    if (!email) {
      setError('Email tidak ditemukan. Silakan kembali ke halaman login.');
      return;
    }

    if (code.length !== 6) {
      setError('Masukkan 6 digit kode OTP');
      return;
    }

    setLoading(true);
    try {
      const result = await signIn('otp-login', {
        email,
        otp: code,
        redirect: false,
      });

      if (result?.error) {
        setError(result.error);
        setLoading(false);
        return;
      }

      const sessionRes = await fetch('/api/auth/session');
      const sessionData = await sessionRes.json();
      const role = sessionData?.user?.role;
      setSuccessMsg('Verifikasi berhasil! Mengalihkan ke dashboard...');
      router.replace(role === 'admin' ? '/admin' : '/portal');
      router.refresh();
    } catch {
      setError('Gagal memverifikasi kode OTP');
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (countdown > 0 || !email) return;
    setError('');
    setResending(true);
    try {
      const res = await fetch('/api/otp/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Gagal mengirim ulang OTP');
      } else {
        setCountdown(59);
        if (data.devOtp) setHintCode(data.devOtp);
        setSuccessMsg('Kode OTP baru telah dikirim.');
        setTimeout(() => setSuccessMsg(''), 3000);
      }
    } catch {
      setError('Gagal mengirim ulang OTP');
    } finally {
      setResending(false);
    }
  };

  const formattedTime = `00:${String(countdown).padStart(2, '0')}`;

  return (
    <AuthBackground>
      <div className="rounded-[20px] border border-[#d5dae1] bg-[#f1f3f6] p-7 sm:p-8 shadow-[0_20px_44px_-24px_rgba(30,40,55,0.35)]">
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

        <div className="mt-6">
          <h2 className="text-xl font-bold text-gray-900">Konfirmasi kode OTP</h2>
          <p className="mt-2 text-sm leading-relaxed text-gray-600">
            Kami mengirim kode 6 digit ke{' '}
            <span className="font-semibold text-gray-900">
              {email || '[nama@gmail.com]'}
            </span>
            . Masukkan kode untuk menyelesaikan pendaftaran.
          </p>

          {hintCode && (
            <div className="mt-3 rounded-xl border border-gray-200 bg-gray-100 px-3.5 py-2 text-xs text-gray-700">
              <span className="font-semibold">Info Dev:</span> Email SMTP belum diisi di{' '}
              <code>.env.local</code>, gunakan kode OTP:{' '}
              <span className="font-mono font-bold text-gray-900">{hintCode}</span>
            </div>
          )}

          {error && (
            <div className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
              {error}
            </div>
          )}

          {successMsg && (
            <div className="mt-3 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-700">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              {successMsg}
            </div>
          )}

          <form onSubmit={handleVerify} className="mt-6">
            <div className="grid grid-cols-6 gap-2 sm:gap-3">
              {digits.map((digit, index) => (
                <input
                  key={index}
                  ref={(el) => {
                    inputRefs.current[index] = el;
                  }}
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={digit}
                  onChange={(e) => handleChange(index, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(index, e)}
                  className="h-12 sm:h-14 w-full rounded-xl border border-gray-300 bg-white text-center text-lg sm:text-xl font-bold text-gray-900 shadow-xs focus:border-gray-800 focus:ring-2 focus:ring-gray-800/15 focus:outline-none transition-all"
                  aria-label={`Digit ${index + 1}`}
                />
              ))}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-gray-800 px-4 py-3 text-sm font-semibold text-white hover:bg-gray-900 active:scale-[0.99] transition-all cursor-pointer disabled:opacity-60"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Verifikasi'}
            </button>
          </form>

          <div className="mt-5 text-center space-y-3">
            <p className="text-xs text-gray-500">
              Tidak menerima kode?{' '}
              {countdown > 0 ? (
                <span>Kirim ulang dalam {formattedTime}</span>
              ) : (
                <button
                  type="button"
                  onClick={handleResend}
                  disabled={resending}
                  className="font-semibold text-gray-900 underline underline-offset-2 hover:text-gray-700 cursor-pointer"
                >
                  {resending ? 'Mengirim...' : 'Kirim ulang kode'}
                </button>
              )}
            </p>

            <div>
              <Link
                href="/login"
                className="text-xs font-semibold text-gray-700 underline underline-offset-2 hover:text-gray-900"
              >
                Gunakan email lain
              </Link>
            </div>
          </div>
        </div>
      </div>
    </AuthBackground>
  );
}

export default function VerifyOTPPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-gray-100">
          <Loader2 className="h-8 w-8 animate-spin text-gray-600" />
        </div>
      }
    >
      <VerifyOTPContent />
    </Suspense>
  );
}
