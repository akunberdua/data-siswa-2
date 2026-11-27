import type { NextAuthOptions } from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';
import bcrypt from 'bcryptjs';
import dbConnect from './mongodb';
import User from './models/User';
import OTP from './models/OTP';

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
        if (!credentials?.email || !credentials?.password) {
          throw new Error('Email dan password wajib diisi');
        }

        const email = credentials.email.trim().toLowerCase();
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
        if (!credentials?.email || !credentials?.otp) {
          throw new Error('Email dan kode OTP wajib diisi');
        }

        const email = credentials.email.trim().toLowerCase();
        await dbConnect();

        const otpRecord = await OTP.findOne({
          email,
          code: credentials.otp.trim(),
          expiresAt: { $gt: new Date() },
        }).sort({ createdAt: -1 });

        if (!otpRecord) {
          throw new Error('Kode OTP tidak valid atau sudah kadaluarsa');
        }

        otpRecord.verified = true;
        await otpRecord.save();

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
