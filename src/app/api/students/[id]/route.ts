import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Student from '@/lib/models/Student';

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    await dbConnect();

    const student = await Student.findById(id).lean();
    if (!student) {
      return NextResponse.json({ error: 'Data siswa tidak ditemukan' }, { status: 404 });
    }

    return NextResponse.json({ student });
  } catch (error) {
    console.error('GET /api/students/[id] error:', error);
    return NextResponse.json({ error: 'Gagal mengambil detail siswa' }, { status: 500 });
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await request.json();
    const { statusVerifikasi } = body;

    const allowedStatuses = [
      'Belum Diverifikasi',
      'Valid',
      'Perlu Survei',
      'Tidak Valid',
    ];

    if (!allowedStatuses.includes(statusVerifikasi)) {
      return NextResponse.json(
        { error: 'Status verifikasi tidak valid' },
        { status: 400 }
      );
    }

    await dbConnect();
    const student = await Student.findByIdAndUpdate(
      id,
      { statusVerifikasi },
      { new: true }
    ).lean();

    if (!student) {
      return NextResponse.json({ error: 'Data siswa tidak ditemukan' }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      message: `Status verifikasi diperbarui menjadi ${statusVerifikasi}`,
      student,
    });
  } catch (error) {
    console.error('PATCH /api/students/[id] error:', error);
    return NextResponse.json(
      { error: 'Gagal memperbarui status verifikasi' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    await dbConnect();

    const deleted = await Student.findByIdAndDelete(id);
    if (!deleted) {
      return NextResponse.json({ error: 'Data siswa tidak ditemukan' }, { status: 404 });
    }

    return NextResponse.json({ success: true, message: 'Data siswa berhasil dihapus' });
  } catch (error) {
    console.error('DELETE /api/students/[id] error:', error);
    return NextResponse.json({ error: 'Gagal menghapus data siswa' }, { status: 500 });
  }
}
