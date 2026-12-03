import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Student from '@/lib/models/Student';
import {
  requireAdmin,
  requireAuth,
  escapeRegex,
  asCleanString,
  isValidImageDataUrl,
  checkRateLimit,
  getClientIp,
} from '@/lib/security';

export async function GET(request: NextRequest) {
  try {
    const auth = await requireAdmin();
    if (auth.error) return auth.error;

    await dbConnect();
    const { searchParams } = new URL(request.url);
    const search = asCleanString(searchParams.get('search'), 100);
    const ekonomi = asCleanString(searchParams.get('ekonomi'), 100);
    const statusKeluarga = asCleanString(searchParams.get('statusKeluarga'), 100);
    const statusVerifikasi = asCleanString(searchParams.get('statusVerifikasi'), 100);

    const query: Record<string, unknown> = {};

    if (search) {
      const safeSearch = escapeRegex(search);
      query.$or = [
        { namaLengkap: { $regex: safeSearch, $options: 'i' } },
        { nisn: { $regex: safeSearch, $options: 'i' } },
        { kelas: { $regex: safeSearch, $options: 'i' } },
      ];
    }

    if (ekonomi && ekonomi !== 'Semua Ekonomi') {
      query.penghasilanOrtu = ekonomi;
    }

    if (statusKeluarga && statusKeluarga !== 'Semua Status Keluarga') {
      query.statusOrtu = statusKeluarga;
    }

    if (statusVerifikasi && statusVerifikasi !== 'Semua Verifikasi') {
      query.statusVerifikasi = statusVerifikasi;
    }

    const students = await Student.find(query).sort({ createdAt: -1 }).lean();

    const allStudents = await Student.find({}).lean();
    const totalTerdata = allStudents.length;
    const prioritasTinggi = allStudents.filter(
      (s) =>
        (s.penghasilanOrtu?.includes('< Rp 1.500.000') ||
          s.penghasilanOrtu?.includes('Sangat Rendah')) &&
        Number(s.jumlahTanggungan) >= 3
    ).length;
    const statusYatimPiatu = allStudents.filter((s) =>
      ['Yatim', 'Piatu', 'Yatim Piatu'].includes(s.statusOrtu)
    ).length;
    const sudahTerverifikasi = allStudents.filter(
      (s) => s.statusVerifikasi === 'Valid'
    ).length;

    return NextResponse.json({
      students,
      stats: {
        totalTerdata,
        prioritasTinggi,
        statusYatimPiatu,
        sudahTerverifikasi,
      },
    });
  } catch (error) {
    console.error('GET /api/students error:', error);
    return NextResponse.json(
      { error: 'Gagal mengambil data siswa' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await requireAuth();
    if (auth.error) return auth.error;

    const ip = getClientIp(request);
    const limit = checkRateLimit(`student-post:${auth.user.id}:${ip}`, 15, 60 * 60 * 1000);
    if (!limit.allowed) {
      return NextResponse.json(
        { error: `Terlalu banyak pengiriman. Coba lagi dalam ${limit.retryAfterSec} detik.` },
        { status: 429 }
      );
    }

    await dbConnect();
    const body = await request.json();

    const namaLengkap = asCleanString(body?.namaLengkap, 120);
    const nisn = asCleanString(body?.nisn, 30);
    const kelas = asCleanString(body?.kelas, 40);
    const noWhatsapp = asCleanString(body?.noWhatsapp, 25);
    const jenisKelamin = asCleanString(body?.jenisKelamin, 20);
    const tahunMasuk = asCleanString(body?.tahunMasuk, 20);
    const statusOrtu = asCleanString(body?.statusOrtu, 40);
    const pekerjaanOrtu = asCleanString(body?.pekerjaanOrtu, 120);
    const penghasilanOrtu = asCleanString(body?.penghasilanOrtu, 80);
    const statusRumah = asCleanString(body?.statusRumah, 40);
    const dayaListrik = asCleanString(body?.dayaListrik, 40);
    const alamat = asCleanString(body?.alamat, 400);

    const jumlahTanggungan = Number(body?.jumlahTanggungan);
    const latitude = Number(body?.latitude);
    const longitude = Number(body?.longitude);

    if (
      !namaLengkap ||
      !nisn ||
      !kelas ||
      !noWhatsapp ||
      !jenisKelamin ||
      !tahunMasuk ||
      !statusOrtu ||
      !pekerjaanOrtu ||
      !penghasilanOrtu ||
      !statusRumah ||
      !dayaListrik ||
      !alamat
    ) {
      return NextResponse.json(
        { error: 'Semua field wajib diisi dengan format yang valid' },
        { status: 400 }
      );
    }

    if (!Number.isFinite(jumlahTanggungan) || jumlahTanggungan < 0 || jumlahTanggungan > 30) {
      return NextResponse.json(
        { error: 'Jumlah tanggungan tidak valid' },
        { status: 400 }
      );
    }

    if (
      !Number.isFinite(latitude) ||
      !Number.isFinite(longitude) ||
      latitude < -90 ||
      latitude > 90 ||
      longitude < -180 ||
      longitude > 180
    ) {
      return NextResponse.json(
        { error: 'Koordinat lokasi tidak valid' },
        { status: 400 }
      );
    }

    const fotoDepan = typeof body?.fotoDepan === 'string' ? body.fotoDepan : '';
    const fotoDalam = typeof body?.fotoDalam === 'string' ? body.fotoDalam : '';

    if (!isValidImageDataUrl(fotoDepan) || !isValidImageDataUrl(fotoDalam)) {
      return NextResponse.json(
        { error: 'Format gambar tidak valid (hanya JPG, PNG, WEBP maksimal 5MB)' },
        { status: 400 }
      );
    }

    const student = await Student.create({
      userId: auth.user.id,
      namaLengkap,
      nisn,
      kelas,
      noWhatsapp,
      jenisKelamin,
      tahunMasuk,
      statusOrtu,
      pekerjaanOrtu,
      penghasilanOrtu,
      jumlahTanggungan,
      statusRumah,
      dayaListrik,
      alamat,
      latitude,
      longitude,
      fotoDepan,
      fotoDalam,
      statusVerifikasi: 'Belum Diverifikasi',
    });

    return NextResponse.json(
      {
        success: true,
        message: 'Data pendataan siswa berhasil disimpan',
        student,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('POST /api/students error:', error);
    return NextResponse.json(
      { error: 'Gagal menyimpan data pendataan siswa' },
      { status: 500 }
    );
  }
}
