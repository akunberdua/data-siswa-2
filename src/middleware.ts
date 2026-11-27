import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { getToken } from 'next-auth/jwt';

const secret = process.env.NEXTAUTH_SECRET || 'sipeda-smkn12-malang-dev-secret-key';

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const token = await getToken({ req: request, secret });

  const isAuthPage =
    pathname === '/login' ||
    pathname === '/register' ||
    pathname === '/verify-otp';

  const isProtectedPage =
    pathname === '/' ||
    pathname.startsWith('/portal') ||
    pathname.startsWith('/admin');

  // 1. Not logged in: block protected pages and redirect to /login
  if (!token) {
    if (isProtectedPage) {
      return NextResponse.redirect(new URL('/login', request.url));
    }
    return NextResponse.next();
  }

  const role = (token.role as string) || 'siswa';
  const homeForRole = role === 'admin' ? '/admin' : '/portal';

  // 2. Already logged in: block /login, /register, /verify-otp and root /
  if (isAuthPage || pathname === '/') {
    return NextResponse.redirect(new URL(homeForRole, request.url));
  }

  // 3. Role isolation: siswa cannot access /admin, admin cannot access /portal
  if (pathname.startsWith('/admin') && role !== 'admin') {
    return NextResponse.redirect(new URL('/portal', request.url));
  }

  if (pathname.startsWith('/portal') && role === 'admin') {
    return NextResponse.redirect(new URL('/admin', request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/', '/login', '/register', '/verify-otp', '/portal/:path*', '/admin/:path*'],
};
