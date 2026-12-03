import type { NextAuthOptions } from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';
import bcrypt from 'bcryptjs';
import dbConnect from './mongodb';
import User from './models/User';
import OTP from './models/OTP';
import { checkRateLimit } from './security';

const adminEmails = (process.env.ADMIN_EMAILS || '')
  .split(',')
  .map((e) => e.trim().toLowerCase())
  .filter(Boolean);

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      id: 'credentials',
      name: 'Email & Password',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        if (
          typeof credentials?.email !== 'string' ||
          typeof credentials?.password !== 'string' ||
          !credentials.email.trim() ||
          !credentials.password
        ) {
          throw new Error('Email dan password wajib diisi');
        }

        const email = credentials.email.trim().toLowerCase();

        const loginLimit = checkRateLimit(`login:${email}`, 10, 10 * 60 * 1000);
        if (!loginLimit.allowed) {
          throw new Error(
            `Terlalu banyak percobaan login. Coba lagi dalam ${loginLimit.retryAfterSec} detik.`
          );
        }

        await dbConnect();

        const user = await User.findOne({ email });
        if (!user || !user.password) {
          throw new Error('Email atau password salah');
        }

        const isMatch = await bcrypt.compare(credentials.password, user.password);
        if (!isMatch) {
          throw new Error('Email atau password salah');
        }

        if (!user.isVerified) {
          throw new Error('UNVERIFIED_OTP');
        }

        return {
          id: user._id.toString(),
          name: user.name,
          email: user.email,
          role: user.role,
          isVerified: user.isVerified,
        };
      },
    }),
    CredentialsProvider({
      id: 'otp-login',
      name: 'Email OTP',
      credentials: {
        email: { label: 'Email', type: 'email' },
        otp: { label: 'Kode OTP', type: 'text' },
      },
      async authorize(credentials) {
        if (
          typeof credentials?.email !== 'string' ||
          typeof credentials?.otp !== 'string' ||
          !credentials.email.trim() ||
          !/^\d{6}$/.test(credentials.otp.trim())
        ) {
          throw new Error('Email dan kode OTP 6 digit wajib diisi');
        }

        const email = credentials.email.trim().toLowerCase();
        const code = credentials.otp.trim();

        await dbConnect();

        const latestOtp = await OTP.findOne({
          email,
          verified: false,
          expiresAt: { $gt: new Date() },
        }).sort({ createdAt: -1 });

        if (!latestOtp) {
          throw new Error('Kode OTP tidak valid atau sudah kadaluarsa');
        }

        if ((latestOtp.attempts || 0) >= 5) {
          await OTP.deleteOne({ _id: latestOtp._id });
          throw new Error('Terlalu banyak percobaan salah. Minta kode OTP baru.');
        }

        if (latestOtp.code !== code) {
          latestOtp.attempts = (latestOtp.attempts || 0) + 1;
          await latestOtp.save();
          throw new Error('Kode OTP salah');
        }

        latestOtp.verified = true;
        await latestOtp.save();

        const isAdmin = adminEmails.includes(email);
        const user = await User.findOne({ email });

        if (!user) {
          throw new Error('Akun tidak ditemukan. Silakan daftar terlebih dahulu.');
        }

        user.isVerified = true;
        if (isAdmin && user.role !== 'admin') {
          user.role = 'admin';
        }
        await user.save();

        return {
          id: user._id.toString(),
          name: user.name,
          email: user.email,
          role: user.role,
          isVerified: user.isVerified,
        };
      },
    }),
  ],
  session: {
    strategy: 'jwt',
    maxAge: 7 * 24 * 60 * 60,
  },
  pages: {
    signIn: '/login',
    error: '/login',
  },
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = (user as { role?: string }).role || 'siswa';
        token.isVerified = (user as { isVerified?: boolean }).isVerified ?? false;
      }

      if (token.email) {
        try {
          await dbConnect();
          const dbUser = await User.findOne({ email: token.email.toLowerCase() }).lean();
          if (dbUser) {
            token.id = String(dbUser._id);
            token.role = dbUser.role;
            token.isVerified = dbUser.isVerified;
          }
        } catch {
          // Keep existing token values
        }
      }

      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        (session.user as { id?: string }).id = token.id as string;
        (session.user as { role?: string }).role = (token.role as string) || 'siswa';
        (session.user as { isVerified?: boolean }).isVerified = Boolean(token.isVerified);
      }
      return session;
    },
  },
  secret: process.env.NEXTAUTH_SECRET || 'sipeda-smkn12-malang-dev-secret-key',
};
