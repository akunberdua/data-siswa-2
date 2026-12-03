'use client';

import React from 'react';

export default function AuthBackground({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen w-full bg-white flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-[420px]">{children}</div>
    </div>
  );
}
