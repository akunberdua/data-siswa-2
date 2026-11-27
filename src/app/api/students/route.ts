import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import dbConnect from '@/lib/mongodb';
import Student from '@/lib/models/Student';
import User from '@/lib/models/User';

export async function GET(request: NextRequest) {
  try {
    await dbConnect();
    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search')?.trim() || '';
    const ekonomi = searchParams.get('ekonomi') || '';
    const statusKeluarga = searchParams.get('statusKeluarga') || '';
    const statusVerifikasi = searchParams.get('statusVerifikasi') || '';

    const query: Record<string, unknown> = {};

    if (search) {
      query.$or = [
        { namaLengkap: { $regex: search, $options: 'i' } },
        { nisn: { $regex: search, $options: 'i' } },
        { kelas: { $regex: search, $options: 'i' } },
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

    // Calculate stats from all students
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
    const session = await getServerSession(authOptions);
    await dbConnect();

    const body = await request.json();

    const requiredFields = [
      'namaLengkap',
      'nisn',
      'kelas',
      'noWhatsapp',
      'jenisKelamin',
      'tahunMasuk',
      'statusOrtu',
      'pekerjaanOrtu',
      'penghasilanOrtu',
      'jumlahTanggungan',
      'statusRumah',
      'dayaListrik',
      'alamat',
      'latitude',
      'longitude',
    ];

    for (const field of requiredFields) {
      if (
        body[field] === undefined ||
        body[field] === null ||
        String(body[field]).trim() === ''
      ) {
        return NextResponse.json(
          { error: `Field ${field} wajib diisi` },
          { status: 400 }
        );
      }
    }

    let userId = (session?.user as { id?: string } | undefined)?.id;

    if (!userId && session?.user?.email) {
      const user = await User.findOne({ email: session.user.email.toLowerCase() });
      if (user) userId = user._id.toString();
    }

    // Fallback user lookup/creation if submitted in demo/guest mode
    if (!userId) {
      const guestEmail = `siswa.${body.nisn}@smkn12malang.sch.id`;
      let guestUser = await User.findOne({ email: guestEmail });
      if (!guestUser) {
        guestUser = await User.create({
          name: body.namaLengkap,
          email: guestEmail,
          role: 'siswa',
          isVerified: true,
        });
      }
      userId = guestUser._id.toString();
    }

    const student = await Student.create({
      userId,
      namaLengkap: body.namaLengkap.trim(),
      nisn: body.nisn.trim(),
      kelas: body.kelas,
      noWhatsapp: body.noWhatsapp.trim(),
      jenisKelamin: body.jenisKelamin,
      tahunMasuk: body.tahunMasuk.trim(),
      statusOrtu: body.statusOrtu,
      pekerjaanOrtu: body.pekerjaanOrtu.trim(),
      penghasilanOrtu: body.penghasilanOrtu,
      jumlahTanggungan: Number(body.jumlahTanggungan),
      statusRumah: body.statusRumah,
      dayaListrik: body.dayaListrik,
      alamat: body.alamat.trim(),
      latitude: Number(body.latitude),
      longitude: Number(body.longitude),
      fotoDepan: body.fotoDepan || '',
      fotoDalam: body.fotoDalam || '',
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
