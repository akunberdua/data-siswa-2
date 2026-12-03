import { NextResponse } from 'next/server';
import * as XLSX from 'xlsx';
import dbConnect from '@/lib/mongodb';
import Student from '@/lib/models/Student';
import { requireAdmin, sanitizeExcelCell } from '@/lib/security';

export async function GET() {
  try {
    const auth = await requireAdmin();
    if (auth.error) return auth.error;

    await dbConnect();
    const students = await Student.find({}).sort({ createdAt: -1 }).lean();

    const rows = students.map((s, idx) => ({
      No: idx + 1,
      'Nama Lengkap': sanitizeExcelCell(s.namaLengkap),
      NISN: sanitizeExcelCell(s.nisn),
      'Kelas / Jurusan': sanitizeExcelCell(s.kelas),
      'No. WhatsApp': sanitizeExcelCell(s.noWhatsapp),
      'Jenis Kelamin': sanitizeExcelCell(s.jenisKelamin),
      'Tahun Masuk': sanitizeExcelCell(s.tahunMasuk),
      'Status Orang Tua': sanitizeExcelCell(s.statusOrtu),
      'Pekerjaan Ortu/Wali': sanitizeExcelCell(s.pekerjaanOrtu),
      'Penghasilan / Bulan': sanitizeExcelCell(s.penghasilanOrtu),
      'Jumlah Tanggungan': sanitizeExcelCell(s.jumlahTanggungan),
      'Status Rumah': sanitizeExcelCell(s.statusRumah),
      'Daya Listrik': sanitizeExcelCell(s.dayaListrik),
      'Alamat Lengkap': sanitizeExcelCell(s.alamat),
      Latitude: s.latitude,
      Longitude: s.longitude,
      'Status Verifikasi': sanitizeExcelCell(s.statusVerifikasi),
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
