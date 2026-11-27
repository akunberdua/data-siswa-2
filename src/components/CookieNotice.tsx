'use client';

import React, { useState } from 'react';
import { X, Cookie } from 'lucide-react';

export default function CookieNotice() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="text-xs font-semibold text-gray-600 hover:text-gray-900 transition-colors cursor-pointer"
      >
        Pemberitahuan cookie
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <div className="flex items-center gap-2 text-gray-800">
                <Cookie className="h-5 w-5 text-gray-600" />
                <h3 className="text-base font-semibold">Pemberitahuan Cookie</h3>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-lg p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="mt-4 text-sm leading-relaxed text-gray-600">
              Website SIPEDA-SISWA SMKN 12 Malang hanya menggunakan cookie esensial untuk
              menyimpan sesi autentikasi dan keamanan login Anda. Tidak ada cookie pelacakan
              iklan pihak ketiga yang digunakan.
            </p>
            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-xl bg-gray-800 px-4 py-2 text-sm font-medium text-white hover:bg-gray-900 transition-colors"
              >
                Mengerti
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
