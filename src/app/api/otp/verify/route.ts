import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import OTP from '@/lib/models/OTP';
import User from '@/lib/models/User';
import { checkRateLimit, getClientIp, asCleanString } from '@/lib/security';

export async function POST(request: NextRequest) {
  try {
    const ip = getClientIp(request);
    const ipLimit = checkRateLimit(`otp-verify:${ip}`, 15, 10 * 60 * 1000);
    if (!ipLimit.allowed) {
      return NextResponse.json(
        { error: `Terlalu banyak percobaan verifikasi. Coba lagi dalam ${ipLimit.retryAfterSec} detik.` },
        { status: 429 }
      );
    }

    const body = await request.json();
    const email = asCleanString(body?.email, 150).toLowerCase();
    const code = asCleanString(body?.code, 10);
    const name = asCleanString(body?.name, 120);

    if (!email || !/^\d{6}$/.test(code)) {
      return NextResponse.json(
        { error: 'Email dan kode OTP 6 digit wajib diisi' },
        { status: 400 }
      );
    }

    await dbConnect();

    const latestOtp = await OTP.findOne({
      email,
      verified: false,
      expiresAt: { $gt: new Date() },
    }).sort({ createdAt: -1 });

    if (!latestOtp) {
      return NextResponse.json(
        { error: 'Kode OTP tidak ditemukan atau sudah kadaluarsa' },
        { status: 400 }
      );
    }

    if ((latestOtp.attempts || 0) >= 5) {
      await OTP.deleteOne({ _id: latestOtp._id });
      return NextResponse.json(
        { error: 'Terlalu banyak percobaan salah. Silakan minta kode OTP baru.' },
        { status: 429 }
      );
    }

    if (latestOtp.code !== code) {
      latestOtp.attempts = (latestOtp.attempts || 0) + 1;
      await latestOtp.save();
      return NextResponse.json(
        { error: 'Kode OTP salah' },
        { status: 400 }
      );
    }

    latestOtp.verified = true;
    await latestOtp.save();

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
