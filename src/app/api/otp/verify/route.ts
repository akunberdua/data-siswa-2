import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import OTP from '@/lib/models/OTP';
import User from '@/lib/models/User';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const email = body?.email?.trim()?.toLowerCase();
    const code = body?.code?.trim();
    const name = body?.name?.trim();

    if (!email || !code) {
      return NextResponse.json(
        { error: 'Email dan kode OTP wajib diisi' },
        { status: 400 }
      );
    }

    await dbConnect();

    const otpRecord = await OTP.findOne({
      email,
      code,
      expiresAt: { $gt: new Date() },
    }).sort({ createdAt: -1 });

    if (!otpRecord) {
      return NextResponse.json(
        { error: 'Kode OTP salah atau sudah kadaluarsa' },
        { status: 400 }
      );
    }

    otpRecord.verified = true;
    await otpRecord.save();

    let user = await User.findOne({ email });
    if (!user) {
      user = await User.create({
        name: name || email.split('@')[0],
        email,
        role: 'siswa',
        isVerified: true,
      });
    } else {
      user.isVerified = true;
      await user.save();
    }

    return NextResponse.json({
      success: true,
      message: 'Verifikasi OTP berhasil',
      user: {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        role: user.role,
        isVerified: user.isVerified,
      },
    });
  } catch (error) {
    console.error('Error verifying OTP:', error);
    return NextResponse.json(
      { error: 'Gagal memverifikasi kode OTP' },
      { status: 500 }
    );
  }
}
