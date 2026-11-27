import React from 'react';
import { redirect } from 'next/navigation';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import Navbar from '@/components/Navbar';
import PortalSiswaForm from '@/components/PortalSiswaForm';

export default async function PortalPage() {
  const session = await getServerSession(authOptions);
  if (!session) {
    redirect('/login');
  }

  const role = (session.user as { role?: string } | undefined)?.role;
  if (role === 'admin') {
    redirect('/admin');
  }

  return (
    <div className="min-h-screen bg-gray-100 flex flex-col">
      <Navbar />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
        <PortalSiswaForm />
      </main>
      <footer className="border-t border-gray-200 bg-white py-4 text-center text-xs text-gray-500">
        &copy; {new Date().getFullYear()} SIPEDA-SISWA &bull; SMK Negeri 12 Malang
      </footer>
    </div>
  );
}
