import { NextResponse } from 'next/server';
import * as XLSX from 'xlsx';
import dbConnect from '@/lib/mongodb';
import Student from '@/lib/models/Student';

export async function GET() {
  try {
    await dbConnect();
    const students = await Student.find({}).sort({ createdAt: -1 }).lean();

    const rows = students.map((s, idx) => ({
      No: idx + 1,
      'Nama Lengkap': s.namaLengkap,
      NISN: s.nisn,
      'Kelas / Jurusan': s.kelas,
      'No. WhatsApp': s.noWhatsapp,
      'Jenis Kelamin': s.jenisKelamin,
      'Tahun Masuk': s.tahunMasuk,
      'Status Orang Tua': s.statusOrtu,
      'Pekerjaan Ortu/Wali': s.pekerjaanOrtu,
      'Penghasilan / Bulan': s.penghasilanOrtu,
      'Jumlah Tanggungan': s.jumlahTanggungan,
      'Status Rumah': s.statusRumah,
      'Daya Listrik': s.dayaListrik,
      'Alamat Lengkap': s.alamat,
      Latitude: s.latitude,
      Longitude: s.longitude,
      'Status Verifikasi': s.statusVerifikasi,
      'Tanggal Input': s.createdAt
        ? new Date(s.createdAt).toLocaleDateString('id-ID')
        : '',
    }));

    const worksheet = XLSX.utils.json_to_sheet(rows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Data Pendataan Siswa');

    const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });

    return new NextResponse(buffer, {
      status: 200,
      headers: {
        'Content-Type':
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition':
          'attachment; filename="Laporan-SIPEDA-SISWA-SMKN12-Malang.xlsx"',
      },
    });
  } catch (error) {
    console.error('GET /api/students/export error:', error);
    return NextResponse.json(
      { error: 'Gagal mengekspor laporan Excel' },
      { status: 500 }
    );
  }
}
