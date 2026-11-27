'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useSession, signOut } from 'next-auth/react';
import { User, ShieldCheck, LogOut, Menu, X } from 'lucide-react';

export default function Navbar() {
  const { data: session } = useSession();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const role = (session?.user as { role?: string } | undefined)?.role || 'siswa';
  const homeHref = role === 'admin' ? '/admin' : '/portal';

  return (
    <header className="sticky top-0 z-40 w-full border-b border-gray-200 bg-white/95 backdrop-blur-md shadow-xs">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        {/* Brand & School Logo */}
        <Link href={homeHref} className="flex items-center gap-3">
          <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-xl border border-gray-200 bg-gray-50 p-0.5 shadow-xs">
            <Image
              src="/logo.jpg"
              alt="Logo SMKN 12 Malang"
              fill
              className="object-contain rounded-lg"
            />
          </div>
          <div className="min-w-0">
            <h1 className="truncate text-base sm:text-lg font-bold tracking-tight text-gray-900">
              SIPEDA-SISWA
            </h1>
            <p className="truncate text-[11px] sm:text-xs text-gray-500">
              Sistem Pendataan Ekonomi & Kondisi Rumah
            </p>
          </div>
        </Link>

        {/* Desktop User Info & Logout */}
        {session?.user && (
          <div className="hidden md:flex items-center gap-3">
            <div className="flex items-center gap-2 rounded-xl border border-gray-200 bg-gray-50 px-3 py-1.5">
              {role === 'admin' ? (
                <ShieldCheck className="h-4 w-4 text-gray-700" />
              ) : (
                <User className="h-4 w-4 text-gray-700" />
              )}
              <div className="text-left">
                <p className="text-xs font-semibold text-gray-800 max-w-[180px] truncate">
                  {session.user.name || session.user.email}
                </p>
                <p className="text-[10px] font-medium text-gray-500 uppercase">
                  {role === 'admin' ? 'Admin Sekolah' : 'Siswa'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => signOut({ callbackUrl: '/login' })}
              title="Keluar"
              className="flex items-center gap-1.5 rounded-xl border border-gray-300 bg-white px-3.5 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-100 transition-colors cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              Keluar
            </button>
          </div>
        )}

        {/* Mobile Hamburger */}
        {session?.user && (
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="md:hidden rounded-lg border border-gray-200 p-2 text-gray-600 hover:bg-gray-100"
            aria-label="Toggle Menu"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        )}
      </div>

      {/* Mobile Dropdown */}
      {mobileMenuOpen && session?.user && (
        <div className="md:hidden border-t border-gray-200 bg-white px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-gray-200 bg-gray-100 text-gray-700">
              {role === 'admin' ? (
                <ShieldCheck className="h-4 w-4" />
              ) : (
                <User className="h-4 w-4" />
              )}
            </div>
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-gray-800">
                {session.user.name || session.user.email}
              </p>
              <p className="text-[11px] text-gray-500 uppercase">
                {role === 'admin' ? 'Admin Sekolah' : 'Siswa'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => signOut({ callbackUrl: '/login' })}
            className="flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-100 shrink-0"
          >
            <LogOut className="h-3.5 w-3.5" />
            Keluar
          </button>
        </div>
      )}
    </header>
  );
}
