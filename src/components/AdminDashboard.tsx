'use client';

import React, { useState, useEffect, useCallback } from 'react';
import dynamic from 'next/dynamic';
import {
  Users,
  AlertTriangle,
  HeartHandshake,
  CheckCircle2,
  Download,
  Search,
  Eye,
  X,
  MapPin,
  Image as ImageIcon,
  Check,
  Ban,
  Loader2,
  RefreshCw,
} from 'lucide-react';

const LeafletMap = dynamic(() => import('@/components/LeafletMap'), {
  ssr: false,
  loading: () => (
    <div className="h-56 w-full rounded-xl border border-gray-200 bg-gray-100 flex items-center justify-center text-xs text-gray-500">
      Memuat peta lokasi siswa...
    </div>
  ),
});

interface StudentRecord {
  _id: string;
  namaLengkap: string;
  nisn: string;
  kelas: string;
  noWhatsapp: string;
  jenisKelamin: string;
  tahunMasuk: string;
  statusOrtu: string;
  pekerjaanOrtu: string;
  penghasilanOrtu: string;
  jumlahTanggungan: number;
  statusRumah: string;
  dayaListrik: string;
  alamat: string;
  latitude: number;
  longitude: number;
  fotoDepan: string;
  fotoDalam: string;
  statusVerifikasi: 'Belum Diverifikasi' | 'Valid' | 'Perlu Survei' | 'Tidak Valid';
  createdAt: string;
}

interface Stats {
  totalTerdata: number;
  prioritasTinggi: number;
  statusYatimPiatu: number;
  sudahTerverifikasi: number;
}

function getStatusBadgeClass(status: string) {
  switch (status) {
    case 'Valid':
      return 'border-emerald-200 bg-emerald-50 text-emerald-700';
    case 'Perlu Survei':
      return 'border-amber-200 bg-amber-50 text-amber-700';
    case 'Tidak Valid':
      return 'border-red-200 bg-red-50 text-red-700';
    default:
      return 'border-gray-200 bg-gray-100 text-gray-700';
  }
}

export default function AdminDashboard() {
  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [stats, setStats] = useState<Stats>({
    totalTerdata: 0,
    prioritasTinggi: 0,
    statusYatimPiatu: 0,
    sudahTerverifikasi: 0,
  });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [ekonomiFilter, setEkonomiFilter] = useState('Semua Ekonomi');
  const [keluargaFilter, setKeluargaFilter] = useState('Semua Status Keluarga');
  const [verifikasiFilter, setVerifikasiFilter] = useState('Semua Verifikasi');

  const [selectedStudent, setSelectedStudent] = useState<StudentRecord | null>(null);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const fetchStudents = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      if (ekonomiFilter !== 'Semua Ekonomi') params.set('ekonomi', ekonomiFilter);
      if (keluargaFilter !== 'Semua Status Keluarga')
        params.set('statusKeluarga', keluargaFilter);
      if (verifikasiFilter !== 'Semua Verifikasi')
        params.set('statusVerifikasi', verifikasiFilter);

      const res = await fetch(`/api/students?${params.toString()}`);
      const data = await res.json();
      if (res.ok) {
        setStudents(data.students || []);
        if (data.stats) setStats(data.stats);
      }
    } catch (err) {
      console.error('Failed to fetch students:', err);
    } finally {
      setLoading(false);
    }
  }, [search, ekonomiFilter, keluargaFilter, verifikasiFilter]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchStudents();
    }, 250);
    return () => clearTimeout(timer);
  }, [fetchStudents]);

  const handleUpdateVerification = async (
    id: string,
    newStatus: 'Valid' | 'Perlu Survei' | 'Tidak Valid'
  ) => {
    setUpdatingStatus(true);
    try {
      const res = await fetch(`/api/students/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ statusVerifikasi: newStatus }),
      });
      const data = await res.json();
      if (res.ok && data.student) {
        setSelectedStudent(data.student);
        await fetchStudents();
      }
    } catch (err) {
      console.error('Failed to update status:', err);
    } finally {
      setUpdatingStatus(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-gray-900">
            Dashboard Monitoring Pendataan
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-gray-600">
            Analisis kondisi ekonomi siswa, status verifikasi, dan prioritas bantuan
            sekolah.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={fetchStudents}
            className="flex items-center gap-1.5 rounded-xl border border-gray-300 bg-white px-3.5 py-2.5 text-xs font-semibold text-gray-700 hover:bg-gray-100 transition-colors cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <a
            href="/api/students/export"
            download="Laporan-SIPEDA-SISWA-SMKN12-Malang.xlsx"
            className="flex items-center justify-center gap-2 rounded-xl bg-gray-800 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white shadow-xs hover:bg-gray-900 transition-colors"
          >
            <Download className="h-4 w-4" />
            Ekspor Laporan (Excel)
          </a>
        </div>
      </div>

      {/* 4 Stat Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-gray-500">Total Terdata</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-gray-200 bg-gray-100 text-gray-700">
              <Users className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-gray-900">{stats.totalTerdata} Siswa</p>
          <p className="mt-1 text-[11px] font-medium text-gray-500">
            Terdaftar di database sekolah
          </p>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-gray-500">
              Prioritas Bantuan (Tinggi)
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-red-200 bg-red-50 text-red-600">
              <AlertTriangle className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-red-600">
            {stats.prioritasTinggi} Siswa
          </p>
          <p className="mt-1 text-[11px] text-gray-500">
            Penghasilan &lt; 1.5jt &amp; Tanggungan &ge; 3
          </p>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-gray-500">Status Yatim / Piatu</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-amber-200 bg-amber-50 text-amber-600">
              <HeartHandshake className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-amber-600">
            {stats.statusYatimPiatu} Siswa
          </p>
          <p className="mt-1 text-[11px] text-gray-500">
            Memerlukan atensi afirmasi khusus
          </p>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-gray-500">Sudah Terverifikasi</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-emerald-600">
            {stats.sudahTerverifikasi} Siswa
          </p>
          <p className="mt-1 text-[11px] text-gray-500">
            Data validasi fisik telah selesai
          </p>
        </div>
      </div>

      {/* Filter Bar + Table Card */}
      <div className="rounded-2xl border border-gray-200 bg-white shadow-xs overflow-hidden">
        {/* Search & Filters */}
        <div className="border-b border-gray-200 p-4 sm:p-5">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
            <div className="relative md:col-span-5">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari nama siswa, NISN, atau kelas..."
                className="w-full rounded-xl border border-gray-300 bg-gray-50 pl-10 pr-4 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 focus:border-gray-700 focus:bg-white focus:outline-none"
              />
            </div>

            <div className="md:col-span-3">
              <select
                value={ekonomiFilter}
                onChange={(e) => setEkonomiFilter(e.target.value)}
                className="w-full rounded-xl border border-gray-300 bg-gray-50 px-3 py-2.5 text-xs sm:text-sm text-gray-700 focus:border-gray-700 focus:bg-white focus:outline-none"
              >
                <option value="Semua Ekonomi">Semua Ekonomi</option>
                <option value="< Rp 1.500.000 / bulan (Sangat Rendah)">
                  &lt; Rp 1.500.000 / bulan
                </option>
                <option value="Rp 1.500.000 - Rp 3.000.000 / bulan">
                  Rp 1.500.000 - Rp 3.000.000
                </option>
                <option value="Rp 3.000.000 - Rp 5.000.000 / bulan">
                  Rp 3.000.000 - Rp 5.000.000
                </option>
                <option value="> Rp 5.000.000 / bulan">&gt; Rp 5.000.000</option>
              </select>
            </div>

            <div className="md:col-span-2">
              <select
                value={keluargaFilter}
                onChange={(e) => setKeluargaFilter(e.target.value)}
                className="w-full rounded-xl border border-gray-300 bg-gray-50 px-3 py-2.5 text-xs sm:text-sm text-gray-700 focus:border-gray-700 focus:bg-white focus:outline-none"
              >
                <option value="Semua Status Keluarga">Semua Status Keluarga</option>
                <option value="Orang Tua Lengkap">Orang Tua Lengkap</option>
                <option value="Yatim">Yatim</option>
                <option value="Piatu">Piatu</option>
                <option value="Yatim Piatu">Yatim Piatu</option>
                <option value="Wali">Wali</option>
              </select>
            </div>

            <div className="md:col-span-2">
              <select
                value={verifikasiFilter}
                onChange={(e) => setVerifikasiFilter(e.target.value)}
                className="w-full rounded-xl border border-gray-300 bg-gray-50 px-3 py-2.5 text-xs sm:text-sm text-gray-700 focus:border-gray-700 focus:bg-white focus:outline-none"
              >
                <option value="Semua Verifikasi">Semua Verifikasi</option>
                <option value="Belum Diverifikasi">Belum Diverifikasi</option>
                <option value="Valid">Valid</option>
                <option value="Perlu Survei">Perlu Survei</option>
                <option value="Tidak Valid">Tidak Valid</option>
              </select>
            </div>
          </div>
        </div>

        {/* Loading / Empty State */}
        {loading ? (
          <div className="flex flex-col items-center justify-center py-16 text-gray-500">
            <Loader2 className="h-7 w-7 animate-spin mb-2" />
            <p className="text-sm">Memuat data siswa...</p>
          </div>
        ) : students.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 px-4 text-center text-gray-500">
            <Users className="h-10 w-10 text-gray-300 mb-3" />
            <p className="text-sm font-semibold text-gray-700">
              Belum ada data siswa yang sesuai
            </p>
            <p className="mt-1 text-xs text-gray-500">
              Siswa dapat mengisi formulir melalui halaman Portal Siswa.
            </p>
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-gray-200 bg-gray-50 text-[11px] font-bold uppercase tracking-wider text-gray-500">
                    <th className="px-5 py-3.5">Siswa</th>
                    <th className="px-4 py-3.5">Status Keluarga</th>
                    <th className="px-4 py-3.5">Ekonomi &amp; Ortu</th>
                    <th className="px-4 py-3.5">Kondisi Rumah</th>
                    <th className="px-4 py-3.5">Status Verifikasi</th>
                    <th className="px-5 py-3.5 text-right">Aksi Detail</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 text-sm">
                  {students.map((s) => (
                    <tr key={s._id} className="hover:bg-gray-50/80 transition-colors">
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-gray-200 bg-gray-100 text-xs font-bold text-gray-700">
                            {s.namaLengkap.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <p className="font-semibold text-gray-900">{s.namaLengkap}</p>
                            <p className="text-xs text-gray-500">
                              {s.nisn} &bull; {s.kelas}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <span className="inline-flex rounded-lg border border-gray-200 bg-gray-100 px-2.5 py-1 text-xs font-medium text-gray-700">
                          {s.statusOrtu}
                        </span>
                      </td>
                      <td className="px-4 py-4">
                        <p className="font-medium text-gray-800">{s.pekerjaanOrtu}</p>
                        <p className="text-xs text-emerald-700 font-medium">
                          {s.penghasilanOrtu}
                        </p>
                      </td>
                      <td className="px-4 py-4">
                        <p className="font-medium text-gray-800">{s.statusRumah}</p>
                        <p className="text-xs text-gray-500">{s.dayaListrik}</p>
                      </td>
                      <td className="px-4 py-4">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${getStatusBadgeClass(
                            s.statusVerifikasi
                          )}`}
                        >
                          {s.statusVerifikasi}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedStudent(s)}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-gray-300 bg-white px-3 py-1.5 text-xs font-semibold text-gray-800 hover:bg-gray-100 transition-colors cursor-pointer"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Detail
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Card View (Rapi saat diakses menggunakan HP) */}
            <div className="md:hidden divide-y divide-gray-200">
              {students.map((s) => (
                <div key={s._id} className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-gray-200 bg-gray-100 text-sm font-bold text-gray-700">
                        {s.namaLengkap.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <p className="text-sm font-bold text-gray-900">{s.namaLengkap}</p>
                        <p className="text-xs text-gray-500">
                          {s.nisn} &bull; {s.kelas}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${getStatusBadgeClass(
                        s.statusVerifikasi
                      )}`}
                    >
                      {s.statusVerifikasi}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 rounded-xl bg-gray-50 p-3 text-xs border border-gray-100">
                    <div>
                      <span className="text-gray-400 block">Status Keluarga</span>
                      <span className="font-medium text-gray-800">{s.statusOrtu}</span>
                    </div>
                    <div>
                      <span className="text-gray-400 block">Kondisi Rumah</span>
                      <span className="font-medium text-gray-800">
                        {s.statusRumah} ({s.dayaListrik})
                      </span>
                    </div>
                    <div className="col-span-2">
                      <span className="text-gray-400 block">Ekonomi &amp; Ortu</span>
                      <span className="font-medium text-gray-800">
                        {s.pekerjaanOrtu} &bull; {s.penghasilanOrtu}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedStudent(s)}
                    className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-gray-800 px-4 py-2.5 text-xs font-semibold text-white hover:bg-gray-900"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Lihat Detail &amp; Verifikasi
                  </button>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Student Detail Modal */}
      {selectedStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 sm:p-6 backdrop-blur-xs">
          <div className="relative max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-gray-200 bg-white shadow-2xl">
            {/* Modal Header */}
            <div className="sticky top-0 z-20 flex items-start justify-between border-b border-gray-200 bg-white/95 px-5 py-4 backdrop-blur-sm">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-gray-200 bg-gray-100 text-sm font-bold text-gray-700">
                  {selectedStudent.namaLengkap.charAt(0).toUpperCase()}
                </div>
                <div>
                  <h3 className="text-base sm:text-lg font-bold text-gray-900">
                    {selectedStudent.namaLengkap}
                  </h3>
                  <p className="text-xs text-gray-500">
                    NISN: {selectedStudent.nisn} | Kelas: {selectedStudent.kelas} | No.
                    HP: {selectedStudent.noWhatsapp}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedStudent(null)}
                className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-700 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-5 sm:p-6 space-y-6">
              {/* Two Info Cards */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-gray-200 bg-gray-50 p-4 space-y-2 text-xs sm:text-sm">
                  <p className="text-xs font-bold uppercase tracking-wider text-gray-500">
                    Informasi Ekonomi &amp; Ortu
                  </p>
                  <p className="text-gray-700">
                    <span className="text-gray-500">Status Ortu:</span>{' '}
                    <strong className="text-gray-900">{selectedStudent.statusOrtu}</strong>
                  </p>
                  <p className="text-gray-700">
                    <span className="text-gray-500">Pekerjaan Ortu:</span>{' '}
                    <strong className="text-gray-900">
                      {selectedStudent.pekerjaanOrtu}
                    </strong>
                  </p>
                  <p className="text-gray-700">
                    <span className="text-gray-500">Penghasilan:</span>{' '}
                    <strong className="text-emerald-700">
                      {selectedStudent.penghasilanOrtu}
                    </strong>
                  </p>
                  <p className="text-gray-700">
                    <span className="text-gray-500">Tanggungan Anak:</span>{' '}
                    <strong className="text-gray-900">
                      {selectedStudent.jumlahTanggungan} orang
                    </strong>
                  </p>
                </div>

                <div className="rounded-xl border border-gray-200 bg-gray-50 p-4 space-y-2 text-xs sm:text-sm">
                  <p className="text-xs font-bold uppercase tracking-wider text-gray-500">
                    Kondisi Hunian &amp; Listrik
                  </p>
                  <p className="text-gray-700">
                    <span className="text-gray-500">Status Rumah:</span>{' '}
                    <strong className="text-gray-900">{selectedStudent.statusRumah}</strong>
                  </p>
                  <p className="text-gray-700">
                    <span className="text-gray-500">Daya Listrik:</span>{' '}
                    <strong className="text-gray-900">{selectedStudent.dayaListrik}</strong>
                  </p>
                  <p className="text-gray-700">
                    <span className="text-gray-500">Alamat Lengkap:</span>{' '}
                    <strong className="text-gray-900">{selectedStudent.alamat}</strong>
                  </p>
                  <p className="text-gray-700">
                    <span className="text-gray-500">Koordinat GPS:</span>{' '}
                    <span className="font-mono text-gray-800">
                      Lat: {selectedStudent.latitude}, Lng: {selectedStudent.longitude}
                    </span>
                  </p>
                </div>
              </div>

              {/* Map */}
              <div>
                <div className="flex items-center gap-2 text-sm font-bold text-gray-900 mb-2.5">
                  <MapPin className="h-4 w-4 text-gray-600" />
                  Peta Lokasi Tempat Tinggal Siswa
                </div>
                <LeafletMap
                  latitude={selectedStudent.latitude}
                  longitude={selectedStudent.longitude}
                  label={selectedStudent.namaLengkap}
                  interactive={false}
                  heightClass="h-56"
                />
              </div>

              {/* House Photos */}
              <div>
                <div className="flex items-center gap-2 text-sm font-bold text-gray-900 mb-3">
                  <ImageIcon className="h-4 w-4 text-gray-600" />
                  Lampiran Foto Rumah Terbaru
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <p className="text-xs font-medium text-gray-500 mb-1.5">
                      Tampak Depan Rumah
                    </p>
                    {selectedStudent.fotoDepan ? (
                      <img
                        src={selectedStudent.fotoDepan}
                        alt="Tampak Depan Rumah"
                        className="h-48 w-full rounded-xl border border-gray-200 object-cover"
                      />
                    ) : (
                      <div className="flex h-48 items-center justify-center rounded-xl border border-gray-200 bg-gray-100 text-xs text-gray-400">
                        Tidak ada foto
                      </div>
                    )}
                  </div>
                  <div>
                    <p className="text-xs font-medium text-gray-500 mb-1.5">
                      Tampak Ruang Utama / Dalam
                    </p>
                    {selectedStudent.fotoDalam ? (
                      <img
                        src={selectedStudent.fotoDalam}
                        alt="Tampak Ruang Utama"
                        className="h-48 w-full rounded-xl border border-gray-200 object-cover"
                      />
                    ) : (
                      <div className="flex h-48 items-center justify-center rounded-xl border border-gray-200 bg-gray-100 text-xs text-gray-400">
                        Tidak ada foto
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Verification Actions */}
              <div className="rounded-xl border border-gray-200 bg-gray-50 p-4">
                <p className="text-xs font-semibold text-gray-600 mb-3">
                  Pembaruan Verifikasi Status Bantuan
                </p>
                <div className="flex flex-col sm:flex-row flex-wrap gap-2.5">
                  <button
                    type="button"
                    disabled={updatingStatus}
                    onClick={() =>
                      handleUpdateVerification(selectedStudent._id, 'Valid')
                    }
                    className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-emerald-700 transition-colors cursor-pointer disabled:opacity-60"
                  >
                    <Check className="h-4 w-4" />
                    Set Valid / Terverifikasi
                  </button>

                  <button
                    type="button"
                    disabled={updatingStatus}
                    onClick={() =>
                      handleUpdateVerification(selectedStudent._id, 'Perlu Survei')
                    }
                    className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-amber-600 transition-colors cursor-pointer disabled:opacity-60"
                  >
                    <Eye className="h-4 w-4" />
                    Tandai Perlu Survei Lapangan
                  </button>

                  <button
                    type="button"
                    disabled={updatingStatus}
                    onClick={() =>
                      handleUpdateVerification(selectedStudent._id, 'Tidak Valid')
                    }
                    className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-rose-700 transition-colors cursor-pointer disabled:opacity-60"
                  >
                    <Ban className="h-4 w-4" />
                    Tolak / Tidak Valid
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
