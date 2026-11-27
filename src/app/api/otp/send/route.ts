import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import OTP from '@/lib/models/OTP';
import { generateOTP, sendOTPEmail } from '@/lib/email';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const email = body?.email?.trim()?.toLowerCase();

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: 'Alamat email tidak valid' },
        { status: 400 }
      );
    }

    await dbConnect();

    // Remove previous unverified OTPs for this email
    await OTP.deleteMany({ email, verified: false });

    const code = generateOTP();
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes

    await OTP.create({
      email,
      code,
      expiresAt,
      verified: false,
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

    // Fallback notice when SMTP env vars are not yet configured
    console.warn(`[SIPEDA OTP] Email SMTP belum dikonfigurasi. OTP untuk ${email}: ${code}`);
    return NextResponse.json({
      success: true,
      message: `OTP dibuat untuk ${email}. Konfigurasi EMAIL_USER & EMAIL_PASS di .env.local untuk pengiriman email asli.`,
      devOtp: process.env.NODE_ENV !== 'production' ? code : undefined,
    });
  } catch (error) {
    console.error('Error sending OTP:', error);
    return NextResponse.json(
      { error: 'Gagal mengirim kode OTP. Periksa konfigurasi email bot & database.' },
      { status: 500 }
    );
  }
}
