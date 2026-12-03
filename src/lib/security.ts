import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import mongoose from 'mongoose';
import { authOptions } from './auth';

export interface AuthSessionUser {
  id: string;
  name?: string | null;
  email?: string | null;
  role: string;
  isVerified: boolean;
}

/**
 * Require a valid, OTP-verified authenticated session.
 */
export async function requireAuth(): Promise<
  { user: AuthSessionUser; error?: never } | { user?: never; error: NextResponse }
> {
  const session = await getServerSession(authOptions);
  const user = session?.user as AuthSessionUser | undefined;

  if (!session || !user?.email || !user?.id) {
    return {
      error: NextResponse.json(
        { error: 'Unauthorized: Silakan login terlebih dahulu.' },
        { status: 401 }
      ),
    };
  }

  if (!user.isVerified) {
    return {
      error: NextResponse.json(
        { error: 'Forbidden: Akun belum terverifikasi OTP.' },
        { status: 403 }
      ),
    };
  }

  return { user };
}

/**
 * Require an authenticated Admin session.
 */
export async function requireAdmin(): Promise<
  { user: AuthSessionUser; error?: never } | { user?: never; error: NextResponse }
> {
  const auth = await requireAuth();
  if (auth.error) return auth;

  if (auth.user.role !== 'admin') {
    return {
      error: NextResponse.json(
        { error: 'Forbidden: Akses khusus Admin sekolah.' },
        { status: 403 }
      ),
    };
  }

  return auth;
}

/**
 * Extract client IP for rate limiting.
 */
export function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    return forwarded.split(',')[0].trim();
  }
  return request.headers.get('x-real-ip') || 'unknown';
}

// Simple in-memory rate limiter (per serverless instance)
const rateStore = new Map<string, { count: number; resetAt: number }>();

export function checkRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number
): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const entry = rateStore.get(key);

  // Periodic cleanup
  if (rateStore.size > 5000) {
    for (const [k, v] of rateStore.entries()) {
      if (v.resetAt < now) rateStore.delete(k);
    }
  }

  if (!entry || entry.resetAt <= now) {
    rateStore.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, retryAfterSec: 0 };
  }

  if (entry.count >= maxRequests) {
    return {
      allowed: false,
      retryAfterSec: Math.ceil((entry.resetAt - now) / 1000),
    };
  }

  entry.count += 1;
  return { allowed: true, retryAfterSec: 0 };
}

/**
 * Escape special regex characters to prevent ReDoS / NoSQL regex injection.
 */
export function escapeRegex(input: string): string {
  return input.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Validate MongoDB ObjectId.
 */
export function isValidObjectId(id: string): boolean {
  return mongoose.Types.ObjectId.isValid(id);
}

/**
 * Ensure input is a plain string (blocks NoSQL object injection like { $ne: "" }).
 */
export function asCleanString(val: unknown, maxLen = 300): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

/**
 * Validate base64 image data URL (only JPEG, PNG, WEBP allowed; blocks SVG/HTML XSS).
 */
export function isValidImageDataUrl(val: unknown): boolean {
  if (typeof val !== 'string') return false;
  if (val === '') return true;
  if (val.length > 7_000_000) return false; // ~5MB binary max
  return /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(val);
}

/**
 * Prevent Excel CSV/Formula injection when exporting cells.
 */
export function sanitizeExcelCell(val: unknown): string | number {
  if (typeof val === 'number') return val;
  const str = String(val ?? '');
  if (/^[=+\-@\t\r]/.test(str)) {
    return `'${str}`;
  }
  return str;
}
