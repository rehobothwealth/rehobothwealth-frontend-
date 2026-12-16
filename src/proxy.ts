import { NextResponse, type NextRequest } from 'next/server';
import { STELLAR_NETWORK } from '@/config/stellar';

function extractOrigin(value: string | undefined | null): string | null {
  if (!value) {
    return null;
  }
  try {
    return new URL(value).origin;
  } catch {
    return null;
  }
}

function buildConnectSources(): string {
  const origins = new Set<string>([
    extractOrigin(STELLAR_NETWORK.horizonUrl) ?? '',
    extractOrigin(STELLAR_NETWORK.rpcUrl) ?? '',
    'https://horizon-testnet.stellar.org',
    'https://soroban-testnet.stellar.org',
    'https://horizon.stellar.org',
    'https://soroban.stellar.org',
    'https://horizon-futurenet.stellar.org',
    'https://rpc-futurenet.stellar.org',
  ]);
  origins.delete('');
  return Array.from(origins).join(' ');
}

function buildCsp(): string {
  const isDev = process.env.NODE_ENV === 'development';
  const connectSources = buildConnectSources();
  // Static App Router pages are prerendered without per-request nonces, so a
  // nonce-only script policy would block hydration. Keep the rest restrictive.
  return [
    "default-src 'self'",
    isDev ? "script-src 'self' 'unsafe-inline' 'unsafe-eval'" : "script-src 'self' 'unsafe-inline'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self' data:",
    `connect-src 'self' ${connectSources}${isDev ? ' ws: wss:' : ''}`,
    "worker-src 'self' blob:",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "object-src 'none'",
  ].join('; ');
}

const PROTECTED_PREFIXES = [
  '/dashboard',
  '/portfolio',
  '/assets',
  '/vaults',
  '/strategies',
  '/transactions',
  '/analytics',
  '/ai-assistant',
  '/notifications',
  '/settings',
];

function isProtectedPath(pathname: string): boolean {
  return PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  if (isProtectedPath(pathname) && !request.cookies.get('rw_session')?.value) {
    const connectUrl = request.nextUrl.clone();
    connectUrl.pathname = '/connect-wallet';
    connectUrl.search = '';
    connectUrl.searchParams.set('next', `${pathname}${search}`);
    return NextResponse.redirect(connectUrl);
  }

  const isDev = process.env.NODE_ENV === 'development';
  const csp = buildCsp();

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set('Content-Security-Policy', csp);

  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set('Content-Security-Policy', csp);
  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('X-Frame-Options', 'DENY');
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  response.headers.set(
    'Permissions-Policy',
    'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
  );
  if (!isDev) {
    response.headers.set('Strict-Transport-Security', 'max-age=63072000; includeSubDomains');
  }
  return response;
}

export const config = {
  matcher: [
    {
      source: '/((?!_next/static|_next/image|favicon.ico|icon.svg|robots.txt|sitemap.xml).*)',
      missing: [
        { type: 'header', key: 'next-router-prefetch' },
        { type: 'header', key: 'purpose', value: 'prefetch' },
      ],
    },
  ],
};
