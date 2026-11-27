'use client';

import React, { useState, useRef } from 'react';
import dynamic from 'next/dynamic';
import {
  UserSquare2,
  Wallet,
  MapPin,
  Camera,
  LocateFixed,
  Send,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  X,
  Loader2,
  Info,
} from 'lucide-react';

const LeafletMap = dynamic(() => import('@/components/LeafletMap'), {
  ssr: false,
  loading: () => (
    <div className="h-64 sm:h-72 w-full rounded-xl border border-gray-200 bg-gray-100 flex items-center justify-center text-xs text-gray-500">
      Memuat peta interaktif...
    </div>
  ),
});

const QUICK_CITIES = [
  { name: 'Malang', lat: -7.9839, lng: 112.6214 },
  { name: 'Surabaya', lat: -7.2575, lng: 112.7521 },
  { name: 'Jakarta', lat: -6.2088, lng: 106.8456 },
  { name: 'Bandung', lat: -6.9175, lng: 107.6191 },
  { name: 'Yogyakarta', lat: -7.7956, lng: 110.3695 },
];

const KELAS_OPTIONS = [
  'X RPL 1',
  'X RPL 2',
  'X TKJ 1',
  'X TKJ 2',
  'X DKV 1',
  'X DKV 2',
  'X AKL 1',
  'XI RPL 1',
  'XI RPL 2',
  'XI TKJ 1',
  'XI TKJ 2',
  'XI DKV 1',
  'XI MIPA 3',
  'XII RPL 1',
  'XII RPL 2',
  'XII TKJ 1',
  'XII TKJ 2',
  'XII IPS 1',
];

const INITIAL_FORM = {
  namaLengkap: '',
  nisn: '',
  kelas: '',
  noWhatsapp: '',
  jenisKelamin: 'Laki-laki',
  tahunMasuk: '2024 / 2025',
  statusOrtu: 'Orang Tua Lengkap',
  pekerjaanOrtu: '',
  penghasilanOrtu: '< Rp 1.500.000 / bulan (Sangat Rendah)',
  jumlahTanggungan: '',
  statusRumah: 'Milik Sendiri',
  dayaListrik: '450 VA (Subsidi)',
  alamat: '',
  latitude: -7.9839,
  longitude: 112.6214,
  fotoDepan: '',
  fotoDalam: '',
};

async function compressImageToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (file.size > 5 * 1024 * 1024) {
      reject(new Error('Ukuran file maksimal 5MB'));
      return;
    }
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const maxDim = 1000;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width > height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(event.target?.result || ''));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.75));
      };
      img.onerror = () => reject(new Error('Gagal memproses gambar'));
      img.src = String(event.target?.result || '');
    };
    reader.onerror = () => reject(new Error('Gagal membaca file'));
    reader.readAsDataURL(file);
  });
}

export default function PortalSiswaForm() {
  const [form, setForm] = useState(INITIAL_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const frontInputRef = useRef<HTMLInputElement>(null);
  const insideInputRef = useRef<HTMLInputElement>(null);

  const handleFieldChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleCitySelect = (lat: number, lng: number) => {
    setForm((prev) => ({ ...prev, latitude: lat, longitude: lng }));
  };

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      setError('Browser Anda tidak mendukung fitur GPS/Geolocation.');
      return;
    }
    setLocating(true);
    setError('');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setForm((prev) => ({
          ...prev,
          latitude: Number(pos.coords.latitude.toFixed(4)),
          longitude: Number(pos.coords.longitude.toFixed(4)),
        }));
        setLocating(false);
      },
      () => {
        setError('Gagal mendapatkan lokasi saat ini. Pastikan izin lokasi aktif.');
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleImageUpload = async (
    field: 'fotoDepan' | 'fotoDalam',
    file?: File
  ) => {
    if (!file) return;
    setError('');
    try {
      const base64 = await compressImageToBase64(file);
      setForm((prev) => ({ ...prev, [field]: base64 }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengunggah gambar');
    }
  };

  const handleReset = () => {
    setForm(INITIAL_FORM);
    setError('');
    setSuccess('');
    if (frontInputRef.current) frontInputRef.current.value = '';
    if (insideInputRef.current) insideInputRef.current.value = '';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!form.kelas) {
      setError('Silakan pilih Kelas / Jurusan terlebih dahulu.');
      return;
    }
    if (!form.fotoDepan || !form.fotoDalam) {
      setError('Harap unggah kedua foto kondisi rumah (tampak depan dan ruang utama).');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/students', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          jumlahTanggungan: Number(form.jumlahTanggungan),
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Gagal mengirim data pendataan.');
        setSubmitting(false);
        return;
      }

      setSuccess(
        'Data pendataan siswa berhasil dikirim dan disimpan ke database! Tim admin sekolah akan segera melakukan verifikasi.'
      );
      window.scrollTo({ top: 0, behavior: 'smooth' });
      handleReset();
    } catch {
      setError('Terjadi kesalahan jaringan saat mengirim data.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Intro Banner */}
      <div className="rounded-2xl border border-gray-200 bg-white p-5 sm:p-6 shadow-xs">
        <h2 className="text-lg sm:text-xl font-bold text-gray-900">
          Formulir Pendataan Ekonomi & Kondisi Rumah Siswa
        </h2>
        <p className="mt-1 text-xs sm:text-sm text-gray-600">
          Lengkapi data diri, kondisi ekonomi keluarga, lokasi tempat tinggal, dan unggah
          foto rumah terbaru secara akurat untuk keperluan verifikasi program bantuan
          sekolah.
        </p>
      </div>

      {error && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
          <CheckCircle2 className="h-5 w-5 shrink-0 mt-0.5" />
          <span>{success}</span>
        </div>
      )}

      {/* Section 1: Data Diri & Sekolah */}
      <section className="rounded-2xl border border-gray-200 bg-white p-5 sm:p-6 shadow-xs">
        <div className="flex items-center gap-3 border-b border-gray-100 pb-4">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-gray-200 bg-gray-100 text-gray-700">
            <UserSquare2 className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-gray-900">1. Data Diri & Sekolah</h3>
            <p className="text-xs text-gray-500">Identitas siswa terdaftar di sekolah</p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1.5">
              Nama Lengkap Siswa <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              name="namaLengkap"
              value={form.namaLengkap}
              onChange={handleFieldChange}
              placeholder="Contoh: Ahmad Rizky"
              required
              className="w-full rounded-xl border border-gray-300 bg-gray-50 px-3.5 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 focus:border-gray-700 focus:bg-white focus:outline-none transition-colors"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1.5">
              NISN / Nomor Induk <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              name="nisn"
              value={form.nisn}
              onChange={handleFieldChange}
              placeholder="0061234567"
              required
              className="w-full rounded-xl border border-gray-300 bg-gray-50 px-3.5 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 focus:border-gray-700 focus:bg-white focus:outline-none transition-colors"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1.5">
              Kelas / Jurusan <span className="text-red-500">*</span>
            </label>
            <select
              name="kelas"
              value={form.kelas}
              onChange={handleFieldChange}
              required
              className="w-full rounded-xl border border-gray-300 bg-gray-50 px-3.5 py-2.5 text-sm text-gray-900 focus:border-gray-700 focus:bg-white focus:outline-none transition-colors"
            >
              <option value="">Pilih Kelas</option>
              {KELAS_OPTIONS.map((k) => (
                <option key={k} value={k}>
                  {k}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1.5">
              No. Whatsapp / HP Siswa <span className="text-red-500">*</span>
            </label>
            <input
              type="tel"
              name="noWhatsapp"
              value={form.noWhatsapp}
              onChange={handleFieldChange}
              placeholder="081234567890"
              required
              className="w-full rounded-xl border border-gray-300 bg-gray-50 px-3.5 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 focus:border-gray-700 focus:bg-white focus:outline-none transition-colors"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1.5">
              Jenis Kelamin
            </label>
            <select
              name="jenisKelamin"
              value={form.jenisKelamin}
              onChange={handleFieldChange}
              className="w-full rounded-xl border border-gray-300 bg-gray-50 px-3.5 py-2.5 text-sm text-gray-900 focus:border-gray-700 focus:bg-white focus:outline-none transition-colors"
            >
              <option value="Laki-laki">Laki-laki</option>
              <option value="Perempuan">Perempuan</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1.5">
              Tahun Masuk
            </label>
            <input
              type="text"
              name="tahunMasuk"
              value={form.tahunMasuk}
              onChange={handleFieldChange}
              placeholder="2024 / 2025"
              className="w-full rounded-xl border border-gray-300 bg-gray-50 px-3.5 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 focus:border-gray-700 focus:bg-white focus:outline-none transition-colors"
            />
          </div>
        </div>
      </section>

      {/* Section 2: Kondisi Ekonomi & Status Keluarga */}
      <section className="rounded-2xl border border-gray-200 bg-white p-5 sm:p-6 shadow-xs">
        <div className="flex items-center gap-3 border-b border-gray-100 pb-4">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-gray-200 bg-gray-100 text-gray-700">
            <Wallet className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-gray-900">
              2. Kondisi Ekonomi & Status Keluarga
            </h3>
            <p className="text-xs text-gray-500">
              Informasi penghasilan, tanggungan, dan status orang tua
            </p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1.5">
              Status Keberadaan Orang Tua <span className="text-red-500">*</span>
            </label>
            <select
              name="statusOrtu"
              value={form.statusOrtu}
              onChange={handleFieldChange}
              required
              className="w-full rounded-xl border border-gray-300 bg-gray-50 px-3.5 py-2.5 text-sm text-gray-900 focus:border-gray-700 focus:bg-white focus:outline-none transition-colors"
            >
              <option value="Orang Tua Lengkap">Orang Tua Lengkap</option>
              <option value="Yatim">Yatim</option>
              <option value="Piatu">Piatu</option>
              <option value="Yatim Piatu">Yatim Piatu</option>
              <option value="Wali">Tinggal dengan Wali</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1.5">
              Pekerjaan Utama Orang Tua/Wali <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              name="pekerjaanOrtu"
              value={form.pekerjaanOrtu}
              onChange={handleFieldChange}
              placeholder="Contoh: Buruh Harian / Pedagang Kecil"
              required
              className="w-full rounded-xl border border-gray-300 bg-gray-50 px-3.5 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 focus:border-gray-700 focus:bg-white focus:outline-none transition-colors"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1.5">
              Total Penghasilan Ortu per Bulan <span className="text-red-500">*</span>
            </label>
            <select
              name="penghasilanOrtu"
              value={form.penghasilanOrtu}
              onChange={handleFieldChange}
              required
              className="w-full rounded-xl border border-gray-300 bg-gray-50 px-3.5 py-2.5 text-sm text-gray-900 focus:border-gray-700 focus:bg-white focus:outline-none transition-colors"
            >
              <option value="< Rp 1.500.000 / bulan (Sangat Rendah)">
                &lt; Rp 1.500.000 / bulan (Sangat Rendah)
              </option>
              <option value="Rp 1.500.000 - Rp 3.000.000 / bulan">
                Rp 1.500.000 - Rp 3.000.000 / bulan
              </option>
              <option value="Rp 3.000.000 - Rp 5.000.000 / bulan">
                Rp 3.000.000 - Rp 5.000.000 / bulan
              </option>
              <option value="> Rp 5.000.000 / bulan">&gt; Rp 5.000.000 / bulan</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1.5">
              Jumlah Tanggungan Anak <span className="text-red-500">*</span>
            </label>
            <input
              type="number"
              min={1}
              max={20}
              name="jumlahTanggungan"
              value={form.jumlahTanggungan}
              onChange={handleFieldChange}
              placeholder="Contoh: 3"
              required
              className="w-full rounded-xl border border-gray-300 bg-gray-50 px-3.5 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 focus:border-gray-700 focus:bg-white focus:outline-none transition-colors"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1.5">
              Status Kepemilikan Rumah <span className="text-red-500">*</span>
            </label>
            <select
              name="statusRumah"
              value={form.statusRumah}
              onChange={handleFieldChange}
              required
              className="w-full rounded-xl border border-gray-300 bg-gray-50 px-3.5 py-2.5 text-sm text-gray-900 focus:border-gray-700 focus:bg-white focus:outline-none transition-colors"
            >
              <option value="Milik Sendiri">Milik Sendiri</option>
              <option value="Sewa/Kontrak">Sewa / Kontrak</option>
              <option value="Menumpang">Menumpang</option>
              <option value="Rumah Dinas">Rumah Dinas</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1.5">
              Daya Listrik Rumah
            </label>
            <select
              name="dayaListrik"
              value={form.dayaListrik}
              onChange={handleFieldChange}
              className="w-full rounded-xl border border-gray-300 bg-gray-50 px-3.5 py-2.5 text-sm text-gray-900 focus:border-gray-700 focus:bg-white focus:outline-none transition-colors"
            >
              <option value="450 VA (Subsidi)">450 VA (Subsidi)</option>
              <option value="900 VA (Subsidi)">900 VA (Subsidi)</option>
              <option value="900 VA (Non-Subsidi)">900 VA (Non-Subsidi)</option>
              <option value="1300 VA">1300 VA</option>
              <option value="2200 VA+">2200 VA atau lebih</option>
            </select>
          </div>
        </div>
      </section>

      {/* Section 3: Alamat & Peta Interaktif Lokasi Indonesia */}
      <section className="rounded-2xl border border-gray-200 bg-white p-5 sm:p-6 shadow-xs">
        <div className="flex items-center gap-3 border-b border-gray-100 pb-4">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-gray-200 bg-gray-100 text-gray-700">
            <MapPin className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-gray-900">
              3. Alamat & Peta Interaktif Lokasi Indonesia
            </h3>
            <p className="text-xs text-gray-500">
              Pilih titik tempat tinggal Anda langsung pada peta wilayah Indonesia
            </p>
          </div>
        </div>

        {/* Quick City Buttons & Current Location */}
        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-xl border border-gray-200 bg-gray-50 p-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-gray-600">Pilih Kota Cepat:</span>
            {QUICK_CITIES.map((city) => (
              <button
                key={city.name}
                type="button"
                onClick={() => handleCitySelect(city.lat, city.lng)}
                className="rounded-lg border border-gray-300 bg-white px-2.5 py-1 text-xs font-medium text-gray-700 hover:bg-gray-100 transition-colors cursor-pointer"
              >
                {city.name}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleUseCurrentLocation}
            disabled={locating}
            className="flex items-center justify-center gap-1.5 rounded-xl bg-gray-800 px-3.5 py-2 text-xs font-semibold text-white hover:bg-gray-900 transition-colors cursor-pointer disabled:opacity-60"
          >
            {locating ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <LocateFixed className="h-3.5 w-3.5" />
            )}
            Gunakan Lokasi Saya Saat Ini
          </button>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-5 lg:grid-cols-2">
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                Alamat Jalan / RT / RW / Desa <span className="text-red-500">*</span>
              </label>
              <textarea
                name="alamat"
                rows={4}
                value={form.alamat}
                onChange={handleFieldChange}
                placeholder="Jl. Merdeka No. 12, RT 03/RW 05, Desa Sukamaju, Kec. Lowokwaru"
                required
                className="w-full rounded-xl border border-gray-300 bg-gray-50 px-3.5 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 focus:border-gray-700 focus:bg-white focus:outline-none transition-colors"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                  Latitude (Lintang)
                </label>
                <input
                  type="number"
                  step="any"
                  name="latitude"
                  value={form.latitude}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      latitude: Number(e.target.value),
                    }))
                  }
                  className="w-full rounded-xl border border-gray-300 bg-gray-50 px-3.5 py-2.5 text-sm font-mono text-gray-900 focus:border-gray-700 focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                  Longitude (Bujur)
                </label>
                <input
                  type="number"
                  step="any"
                  name="longitude"
                  value={form.longitude}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      longitude: Number(e.target.value),
                    }))
                  }
                  className="w-full rounded-xl border border-gray-300 bg-gray-50 px-3.5 py-2.5 text-sm font-mono text-gray-900 focus:border-gray-700 focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <p className="flex items-start gap-2 text-xs text-gray-500">
              <Info className="h-4 w-4 shrink-0 text-gray-400 mt-0.5" />
              Klik di mana saja pada peta Leaflet di sebelah kanan (atau geser pin) untuk
              meletakkan penanda lokasi rumah Anda di Indonesia.
            </p>
          </div>

          <div>
            <LeafletMap
              latitude={form.latitude}
              longitude={form.longitude}
              label="Lokasi Rumah Saya"
              interactive={true}
              onLocationChange={(lat, lng) =>
                setForm((prev) => ({ ...prev, latitude: lat, longitude: lng }))
              }
            />
          </div>
        </div>
      </section>

      {/* Section 4: Upload & Pratinjau Foto Kondisi Rumah */}
      <section className="rounded-2xl border border-gray-200 bg-white p-5 sm:p-6 shadow-xs">
        <div className="flex items-center gap-3 border-b border-gray-100 pb-4">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-gray-200 bg-gray-100 text-gray-700">
            <Camera className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-gray-900">
              4. Upload & Pratinjau Foto Kondisi Rumah
            </h3>
            <p className="text-xs text-gray-500">
              Unggah foto terbaru bagian depan dan ruang utama tempat tinggal
            </p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2">
          {/* Foto Tampak Depan Rumah */}
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-2">
              Foto Tampak Depan Rumah <span className="text-red-500">*</span>
            </label>
            <input
              ref={frontInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => handleImageUpload('fotoDepan', e.target.files?.[0])}
              className="hidden"
              id="foto-depan-input"
            />
            {form.fotoDepan ? (
              <div className="relative overflow-hidden rounded-xl border border-gray-200 bg-gray-100">
                <img
                  src={form.fotoDepan}
                  alt="Pratinjau Tampak Depan"
                  className="h-52 w-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => setForm((prev) => ({ ...prev, fotoDepan: '' }))}
                  className="absolute right-2.5 top-2.5 rounded-full bg-gray-900/80 p-1.5 text-white hover:bg-gray-900 cursor-pointer"
                  title="Hapus Foto"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <label
                htmlFor="foto-depan-input"
                className="flex h-48 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-gray-300 bg-gray-50 p-4 text-center hover:border-gray-500 hover:bg-gray-100/70 transition-colors"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white border border-gray-200 text-gray-500 shadow-xs">
                  <Camera className="h-5 w-5" />
                </div>
                <p className="mt-3 text-xs sm:text-sm font-semibold text-gray-700">
                  Klik atau seret foto tampak depan di sini
                </p>
                <p className="mt-1 text-[11px] text-gray-400">
                  Format: JPG, PNG, WEBP (Max 5MB)
                </p>
              </label>
            )}
          </div>

          {/* Foto Ruang Utama / Dalam Rumah */}
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-2">
              Foto Ruang Utama / Dalam Rumah <span className="text-red-500">*</span>
            </label>
            <input
              ref={insideInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => handleImageUpload('fotoDalam', e.target.files?.[0])}
              className="hidden"
              id="foto-dalam-input"
            />
            {form.fotoDalam ? (
              <div className="relative overflow-hidden rounded-xl border border-gray-200 bg-gray-100">
                <img
                  src={form.fotoDalam}
                  alt="Pratinjau Ruang Utama"
                  className="h-52 w-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => setForm((prev) => ({ ...prev, fotoDalam: '' }))}
                  className="absolute right-2.5 top-2.5 rounded-full bg-gray-900/80 p-1.5 text-white hover:bg-gray-900 cursor-pointer"
                  title="Hapus Foto"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <label
                htmlFor="foto-dalam-input"
                className="flex h-48 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-gray-300 bg-gray-50 p-4 text-center hover:border-gray-500 hover:bg-gray-100/70 transition-colors"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white border border-gray-200 text-gray-500 shadow-xs">
                  <Camera className="h-5 w-5" />
                </div>
                <p className="mt-3 text-xs sm:text-sm font-semibold text-gray-700">
                  Klik atau seret foto bagian dalam di sini
                </p>
                <p className="mt-1 text-[11px] text-gray-400">
                  Format: JPG, PNG, WEBP (Max 5MB)
                </p>
              </label>
            )}
          </div>
        </div>
      </section>

      {/* Bottom Submit & Reset Actions */}
      <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-3 pt-2">
        <button
          type="button"
          onClick={handleReset}
          disabled={submitting}
          className="flex items-center justify-center gap-2 rounded-xl border border-gray-300 bg-white px-5 py-3 text-sm font-semibold text-gray-700 hover:bg-gray-100 transition-colors cursor-pointer"
        >
          <RotateCcw className="h-4 w-4" />
          Reset Form
        </button>

        <button
          type="submit"
          disabled={submitting}
          className="flex items-center justify-center gap-2 rounded-xl bg-gray-800 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-gray-900 transition-colors cursor-pointer disabled:opacity-60"
        >
          {submitting ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Send className="h-4 w-4" />
          )}
          Kirim Data Pendataan
        </button>
      </div>
    </form>
  );
}
