'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { signIn } from 'next-auth/react';

interface AuthCardProps {
  initialMode?: 'login' | 'register';
}

export default function AuthCard({ initialMode = 'login' }: AuthCardProps) {
  const router = useRouter();
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);

  // Login states
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);

  // Register states
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirm, setRegConfirm] = useState('');
  const [regChecked, setRegChecked] = useState(false);

  // Feedback states
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<{ text: string; type: 'err' | 'ok' | '' }>({
    text: '',
    type: '',
  });
  const [invalidField, setInvalidField] = useState<string>('');

  const clearMsg = () => {
    setMsg({ text: '', type: '' });
    setInvalidField('');
  };

  const switchMode = (nextMode: 'login' | 'register') => {
    setMode(nextMode);
    clearMsg();
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    clearMsg();

    if (!/^\S+@\S+\.\S+$/.test(loginEmail.trim())) {
      setInvalidField('u');
      setMsg({ text: 'Masukkan email yang valid.', type: 'err' });
      return;
    }

    if (loginPassword.length < 6) {
      setInvalidField('p');
      setMsg({ text: 'Kata sandi minimal 6 karakter.', type: 'err' });
      return;
    }

    setLoading(true);
    try {
      const emailClean = loginEmail.trim().toLowerCase();
      const result = await signIn('credentials', {
        email: emailClean,
        password: loginPassword,
        redirect: false,
      });

      if (result?.error) {
        if (result.error === 'UNVERIFIED_OTP') {
          const otpRes = await fetch('/api/otp/send', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: emailClean }),
          });
          const otpData = await otpRes.json();
          const params = new URLSearchParams({
            email: emailClean,
            mode: 'register',
          });
          if (otpData.devOtp) params.set('hint', otpData.devOtp);
          router.push(`/verify-otp?${params.toString()}`);
          return;
        }
        setMsg({ text: result.error, type: 'err' });
        setLoading(false);
        return;
      }

      setMsg({
        text: 'Berhasil masuk. Mengalihkan ke beranda…',
        type: 'ok',
      });

      const sessionRes = await fetch('/api/auth/session');
      const sessionData = await sessionRes.json();
      const userRole = sessionData?.user?.role;
      router.replace(userRole === 'admin' ? '/admin' : '/portal');
      router.refresh();
    } catch {
      setMsg({ text: 'Terjadi kesalahan saat masuk.', type: 'err' });
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    clearMsg();

    if (!regName.trim()) {
      setInvalidField('rn');
      setMsg({ text: 'Nama lengkap belum diisi.', type: 'err' });
      return;
    }

    if (!/^\S+@\S+\.\S+$/.test(regEmail.trim())) {
      setInvalidField('re');
      setMsg({ text: 'Format email belum benar.', type: 'err' });
      return;
    }

    if (regPassword.length < 6) {
      setInvalidField('rp');
      setMsg({ text: 'Kata sandi minimal 6 karakter.', type: 'err' });
      return;
    }

    if (regConfirm !== regPassword) {
      setInvalidField('rc');
      setMsg({ text: 'Kata sandi tidak sama.', type: 'err' });
      return;
    }

    if (!regChecked) {
      setMsg({ text: 'Centang pernyataan data sudah benar.', type: 'err' });
      return;
    }

    setLoading(true);
    try {
      const emailClean = regEmail.trim().toLowerCase();
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: regName.trim(),
          email: emailClean,
          password: regPassword,
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        setMsg({ text: data.error || 'Gagal mendaftar.', type: 'err' });
        setLoading(false);
        return;
      }

      setMsg({
        text: 'Pendaftaran terkirim. Mengalihkan ke verifikasi OTP…',
        type: 'ok',
      });

      const params = new URLSearchParams({
        email: emailClean,
        mode: 'register',
      });
      if (data.devOtp) params.set('hint', data.devOtp);
      router.push(`/verify-otp?${params.toString()}`);
    } catch {
      setMsg({ text: 'Terjadi kesalahan jaringan.', type: 'err' });
      setLoading(false);
    }
  };

  return (
    <main
      className="relative w-full rounded-[20px] bg-[#f1f3f6] border border-[#d5dae1] px-5 pt-6 pb-6 sm:px-8 sm:pt-[30px] sm:pb-[26px] shadow-[0_20px_44px_-24px_rgba(30,40,55,0.35)] text-[#242a33]"
      style={{ fontFamily: '"Plus Jakarta Sans", system-ui, "Segoe UI", Arial, sans-serif' }}
    >
      {/* Header */}
      <div className="flex items-center gap-4 mb-[22px]">
        <div className="relative flex-none w-[76px] h-[76px] rounded-full overflow-hidden bg-white shadow-[0_0_0_3px_#fff,0_0_0_5px_#c3c9d1,0_8px_16px_-8px_rgba(30,40,55,0.45)]">
          <Image
            src="/logo.jpg"
            alt="Logo SMK Negeri 12 Malang"
            fill
            className="object-cover"
          />
        </div>
        <div>
          <h1 className="m-0 text-[1.3rem] font-extrabold leading-[1.2] text-[#242a33]">
            SMK Negeri 12 Malang
          </h1>
          <p className="mt-1 mb-0 text-[0.88rem] text-[#667080]">
            {mode === 'register'
              ? 'Buat akun portal sekolah'
              : 'Masuk ke portal sekolah'}
          </p>
        </div>
      </div>

      {/* Mode Tabs */}
      <div
        className="grid grid-cols-2 border-b border-[#d5dae1] mb-[18px]"
        role="tablist"
      >
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'login'}
          onClick={() => switchMode('login')}
          className={`h-[42px] border-0 bg-transparent font-bold text-[0.95rem] cursor-pointer border-b-[3px] -mb-[1px] transition-colors ${
            mode === 'login'
              ? 'text-[#242a33] border-b-[#078a3e]'
              : 'text-[#667080] border-b-transparent hover:text-[#242a33]'
          }`}
        >
          Masuk
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'register'}
          onClick={() => switchMode('register')}
          className={`h-[42px] border-0 bg-transparent font-bold text-[0.95rem] cursor-pointer border-b-[3px] -mb-[1px] transition-colors ${
            mode === 'register'
              ? 'text-[#242a33] border-b-[#078a3e]'
              : 'text-[#667080] border-b-transparent hover:text-[#242a33]'
          }`}
        >
          Daftar
        </button>
      </div>

      {/* Status Message */}
      {msg.text && (
        <div
          role="alert"
          aria-live="polite"
          className={`mb-[14px] text-[0.85rem] font-medium ${
            msg.type === 'err' ? 'text-[#b3261e]' : 'text-[#078a3e]'
          }`}
        >
          {msg.text}
        </div>
      )}

      {/* Login Form */}
      {mode === 'login' ? (
        <form onSubmit={handleLogin} noValidate>
          <div className="mb-4">
            <label
              htmlFor="u"
              className="block text-[0.84rem] font-semibold mb-1.5 text-[#242a33]"
            >
              Email
            </label>
            <input
              id="u"
              type="email"
              autoComplete="username"
              placeholder="nama@email.com"
              value={loginEmail}
              onChange={(e) => setLoginEmail(e.target.value)}
              aria-invalid={invalidField === 'u'}
              className={`w-full h-12 px-[14px] rounded-[10px] bg-white text-[#242a33] text-[0.95rem] border transition-all focus:outline-none focus:border-[#078a3e] focus:shadow-[0_0_0_3px_rgba(7,138,62,0.2)] ${
                invalidField === 'u' ? 'border-[#b3261e]' : 'border-[#d5dae1]'
              }`}
            />
          </div>

          <div className="mb-4">
            <label
              htmlFor="p"
              className="block text-[0.84rem] font-semibold mb-1.5 text-[#242a33]"
            >
              Kata sandi
            </label>
            <div className="relative">
              <input
                id="p"
                type={showLoginPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="Masukkan kata sandi"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                aria-invalid={invalidField === 'p'}
                className={`w-full h-12 pl-[14px] pr-[78px] rounded-[10px] bg-white text-[#242a33] text-[0.95rem] border transition-all focus:outline-none focus:border-[#078a3e] focus:shadow-[0_0_0_3px_rgba(7,138,62,0.2)] ${
                  invalidField === 'p' ? 'border-[#b3261e]' : 'border-[#d5dae1]'
                }`}
              />
              <button
                type="button"
                onClick={() => setShowLoginPassword((prev) => !prev)}
                aria-label={
                  showLoginPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'
                }
                className="absolute right-1.5 top-1.5 h-9 px-2.5 border-0 bg-transparent text-[#667080] text-[0.82rem] font-semibold rounded-[8px] cursor-pointer hover:text-[#242a33]"
              >
                {showLoginPassword ? 'Sembunyi' : 'Lihat'}
              </button>
            </div>
          </div>

          <div className="flex items-center text-[0.85rem] mb-5">
            <label className="flex items-center gap-2 m-0 font-medium cursor-pointer text-[#242a33]">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="w-4 h-4 accent-[#078a3e]"
              />
              Ingat saya
            </label>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full h-[50px] border-0 rounded-[10px] font-bold text-[0.98rem] cursor-pointer text-white bg-gradient-to-b from-[#4a525e] to-[#2c323b] shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_8px_18px_-8px_rgba(30,36,46,0.6)] hover:brightness-110 active:translate-y-[1px] transition-all disabled:opacity-60"
          >
            {loading ? 'Memproses...' : 'Masuk'}
          </button>
        </form>
      ) : (
        /* Register Form */
        <form onSubmit={handleRegister} noValidate>
          <div className="mb-4">
            <label
              htmlFor="rn"
              className="block text-[0.84rem] font-semibold mb-1.5 text-[#242a33]"
            >
              Nama lengkap
            </label>
            <input
              id="rn"
              type="text"
              autoComplete="name"
              placeholder="Sesuai data sekolah"
              value={regName}
              onChange={(e) => setRegName(e.target.value)}
              aria-invalid={invalidField === 'rn'}
              className={`w-full h-12 px-[14px] rounded-[10px] bg-white text-[#242a33] text-[0.95rem] border transition-all focus:outline-none focus:border-[#078a3e] focus:shadow-[0_0_0_3px_rgba(7,138,62,0.2)] ${
                invalidField === 'rn' ? 'border-[#b3261e]' : 'border-[#d5dae1]'
              }`}
            />
          </div>

          <div className="mb-4">
            <label
              htmlFor="re"
              className="block text-[0.84rem] font-semibold mb-1.5 text-[#242a33]"
            >
              Email
            </label>
            <input
              id="re"
              type="email"
              autoComplete="email"
              placeholder="nama@email.com"
              value={regEmail}
              onChange={(e) => setRegEmail(e.target.value)}
              aria-invalid={invalidField === 're'}
              className={`w-full h-12 px-[14px] rounded-[10px] bg-white text-[#242a33] text-[0.95rem] border transition-all focus:outline-none focus:border-[#078a3e] focus:shadow-[0_0_0_3px_rgba(7,138,62,0.2)] ${
                invalidField === 're' ? 'border-[#b3261e]' : 'border-[#d5dae1]'
              }`}
            />
          </div>

          <div className="mb-4">
            <label
              htmlFor="rp"
              className="block text-[0.84rem] font-semibold mb-1.5 text-[#242a33]"
            >
              Kata sandi
            </label>
            <input
              id="rp"
              type="password"
              autoComplete="new-password"
              placeholder="Minimal 6 karakter"
              value={regPassword}
              onChange={(e) => setRegPassword(e.target.value)}
              aria-invalid={invalidField === 'rp'}
              className={`w-full h-12 px-[14px] rounded-[10px] bg-white text-[#242a33] text-[0.95rem] border transition-all focus:outline-none focus:border-[#078a3e] focus:shadow-[0_0_0_3px_rgba(7,138,62,0.2)] ${
                invalidField === 'rp' ? 'border-[#b3261e]' : 'border-[#d5dae1]'
              }`}
            />
          </div>

          <div className="mb-4">
            <label
              htmlFor="rc"
              className="block text-[0.84rem] font-semibold mb-1.5 text-[#242a33]"
            >
              Ulangi kata sandi
            </label>
            <input
              id="rc"
              type="password"
              autoComplete="new-password"
              placeholder="Ketik ulang kata sandi"
              value={regConfirm}
              onChange={(e) => setRegConfirm(e.target.value)}
              aria-invalid={invalidField === 'rc'}
              className={`w-full h-12 px-[14px] rounded-[10px] bg-white text-[#242a33] text-[0.95rem] border transition-all focus:outline-none focus:border-[#078a3e] focus:shadow-[0_0_0_3px_rgba(7,138,62,0.2)] ${
                invalidField === 'rc' ? 'border-[#b3261e]' : 'border-[#d5dae1]'
              }`}
            />
          </div>

          <div className="flex items-center text-[0.85rem] mb-5">
            <label className="flex items-center gap-2 m-0 font-medium cursor-pointer text-[#242a33]">
              <input
                id="rt"
                type="checkbox"
                checked={regChecked}
                onChange={(e) => setRegChecked(e.target.checked)}
                className="w-4 h-4 accent-[#078a3e]"
              />
              Data yang saya isi sudah benar
            </label>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full h-[50px] border-0 rounded-[10px] font-bold text-[0.98rem] cursor-pointer text-white bg-gradient-to-b from-[#4a525e] to-[#2c323b] shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_8px_18px_-8px_rgba(30,36,46,0.6)] hover:brightness-110 active:translate-y-[1px] transition-all disabled:opacity-60"
          >
            {loading ? 'Memproses...' : 'Buat akun'}
          </button>

          <p className="mt-2 mb-0 text-[0.78rem] text-[#667080]">
            Kode OTP verifikasi akan dikirim ke email Anda setelah mendaftar.
          </p>
        </form>
      )}

      <p className="mt-5 mb-0 text-center text-[#667080] text-[0.78rem]">
        Butuh bantuan? Hubungi tata usaha sekolah.
      </p>
    </main>
  );
}
