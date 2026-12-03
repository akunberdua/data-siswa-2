import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import dbConnect from '@/lib/mongodb';
import User from '@/lib/models/User';
import OTP from '@/lib/models/OTP';
import { generateOTP, sendOTPEmail } from '@/lib/email';
import { checkRateLimit, getClientIp, asCleanString } from '@/lib/security';

const adminEmails = (process.env.ADMIN_EMAILS || '')
  .split(',')
  .map((e) => e.trim().toLowerCase())
  .filter(Boolean);

export async function POST(request: NextRequest) {
  try {
    const ip = getClientIp(request);
    const limit = checkRateLimit(`register:${ip}`, 10, 10 * 60 * 1000);
    if (!limit.allowed) {
      return NextResponse.json(
        { error: `Terlalu banyak percobaan pendaftaran. Coba lagi dalam ${limit.retryAfterSec} detik.` },
        { status: 429 }
      );
    }

    const body = await request.json();
    const name = asCleanString(body?.name, 120);
    const nisn = asCleanString(body?.nisn, 30);
    const email = asCleanString(body?.email, 150).toLowerCase();
    const password = typeof body?.password === 'string' ? body.password : '';

    if (!email || !password) {
      return NextResponse.json(
        { error: 'Email dan kata sandi wajib diisi' },
        { status: 400 }
      );
    }

    if (!name && !nisn) {
      return NextResponse.json(
        { error: 'Nama lengkap wajib diisi' },
        { status: 400 }
      );
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: 'Format alamat email tidak valid' },
        { status: 400 }
      );
    }

    if (password.length < 6 || password.length > 128) {
      return NextResponse.json(
        { error: 'Kata sandi minimal 6 karakter' },
        { status: 400 }
      );
    }

    await dbConnect();

    const existingUser = await User.findOne({ email });
    if (existingUser && existingUser.isVerified && existingUser.password) {
      return NextResponse.json(
        { error: 'Email sudah terdaftar. Silakan masuk melalui tab Masuk.' },
        { status: 400 }
      );
    }

    // 60-second cooldown for OTP resend per email
    const recentOtp = await OTP.findOne({
      email,
      createdAt: { $gt: new Date(Date.now() - 60 * 1000) },
    });
    if (recentOtp) {
      return NextResponse.json(
        { error: 'Kode OTP baru saja dikirim. Tunggu 60 detik sebelum mencoba lagi.' },
        { status: 429 }
      );
    }

    const hashedPassword = await bcrypt.hash(password, 12);
    const isAdmin = adminEmails.includes(email);
    const displayName = name || `Siswa (${nisn})`;

    if (existingUser) {
      if (nisn) existingUser.nisn = nisn;
      existingUser.password = hashedPassword;
      existingUser.name = displayName;
      await existingUser.save();
    } else {
      await User.create({
        name: displayName,
        nisn: nisn || undefined,
        email,
        password: hashedPassword,
        role: isAdmin ? 'admin' : 'siswa',
        isVerified: false,
      });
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
        message: `Kode OTP telah dikirim ke ${email}`,
      });
    }

    if (process.env.NODE_ENV !== 'production') {
      console.warn(`[SIPEDA OTP] Email SMTP belum dikonfigurasi. OTP untuk ${email}: ${code}`);
    }
    return NextResponse.json({
      success: true,
      message: `Pendaftaran berhasil. Kode OTP dikirim ke ${email}`,
      devOtp: process.env.NODE_ENV !== 'production' ? code : undefined,
    });
  } catch (error) {
    console.error('POST /api/auth/register error:', error);
    return NextResponse.json(
      { error: 'Gagal memproses pendaftaran' },
      { status: 500 }
    );
  }
}
