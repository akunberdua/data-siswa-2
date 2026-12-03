import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import OTP from '@/lib/models/OTP';
import { generateOTP, sendOTPEmail } from '@/lib/email';
import { checkRateLimit, getClientIp, asCleanString } from '@/lib/security';

export async function POST(request: NextRequest) {
  try {
    const ip = getClientIp(request);
    const ipLimit = checkRateLimit(`otp-send:${ip}`, 8, 10 * 60 * 1000);
    if (!ipLimit.allowed) {
      return NextResponse.json(
        { error: `Terlalu banyak permintaan OTP. Coba lagi dalam ${ipLimit.retryAfterSec} detik.` },
        { status: 429 }
      );
    }

    const body = await request.json();
    const email = asCleanString(body?.email, 150).toLowerCase();

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: 'Alamat email tidak valid' },
        { status: 400 }
      );
    }

    await dbConnect();

    // Enforce 60-second cooldown per email in MongoDB
    const recentOtp = await OTP.findOne({
      email,
      createdAt: { $gt: new Date(Date.now() - 60 * 1000) },
    });
    if (recentOtp) {
      return NextResponse.json(
        { error: 'Tunggu 60 detik sebelum meminta kode OTP baru.' },
        { status: 429 }
      );
    }

    await OTP.deleteMany({ email, verified: false });

    const code = generateOTP();
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000);

    await OTP.create({
      email,
      code,
      expiresAt,
      verified: false,
      attempts: 0,
    });

    const isEmailConfigured =
      process.env.EMAIL_USER &&
      process.env.EMAIL_PASS &&
      !process.env.EMAIL_USER.includes('your-email@gmail.com') &&
      !process.env.EMAIL_PASS.includes('your-app-password');

    if (isEmailConfigured) {
      await sendOTPEmail(email, code);
      return NextResponse.json({
        success: true,
        message: `Kode OTP 6 digit telah dikirim ke ${email}`,
      });
    }

    if (process.env.NODE_ENV !== 'production') {
      console.warn(`[SIPEDA OTP] Email SMTP belum dikonfigurasi. OTP untuk ${email}: ${code}`);
    }
    return NextResponse.json({
      success: true,
      message: `OTP dibuat untuk ${email}. Konfigurasi EMAIL_USER & EMAIL_PASS untuk pengiriman email.`,
      devOtp: process.env.NODE_ENV !== 'production' ? code : undefined,
    });
  } catch (error) {
    console.error('Error sending OTP:', error);
    return NextResponse.json(
      { error: 'Gagal mengirim kode OTP.' },
      { status: 500 }
    );
  }
}
