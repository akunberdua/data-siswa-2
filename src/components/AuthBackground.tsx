'use client';

import React from 'react';

export default function AuthBackground({ children }: { children: React.ReactNode }) {
  return (
    <div
      className="relative min-h-screen w-full overflow-hidden flex items-center justify-center p-4 sm:p-6 bg-gray-200 bg-cover bg-center bg-no-repeat"
      style={{ backgroundImage: "url('/auth-bg.jpg')" }}
    >
      {/* Subtle light overlay for readability */}
      <div className="pointer-events-none fixed inset-0 bg-white/15 backdrop-blur-[1px]" />

      {/* Centered Card Slot */}
      <div className="relative z-10 w-full max-w-[430px]">{children}</div>
    </div>
  );
}
