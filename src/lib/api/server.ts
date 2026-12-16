import 'server-only';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import type { ApiErrorResponse, ApiSuccessResponse } from '@/types/api';

export const SESSION_COOKIE_NAME = 'rw_session';
export const DEFAULT_SESSION_MAX_AGE_SECONDS = 3600;

export function getBackendBaseUrl(): string {
  const configured = process.env.BACKEND_API_URL?.trim();
  const base = configured || 'http://localhost:3000/api/v1';
  return base.replace(/\/+$/, '');
}

export function sessionCookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
    path: '/',
  };
}

export async function readSessionToken(): Promise<string | null> {
  const store = await cookies();
  return store.get(SESSION_COOKIE_NAME)?.value ?? null;
}

export function getTokenMaxAgeSeconds(token: string): number {
  try {
    const payloadSegment = token.split('.')[1];
    if (!payloadSegment) {
      return DEFAULT_SESSION_MAX_AGE_SECONDS;
    }
    const payload = JSON.parse(Buffer.from(payloadSegment, 'base64url').toString('utf8')) as {
      exp?: unknown;
    };
    if (typeof payload.exp === 'number') {
      const remaining = Math.floor(payload.exp - Date.now() / 1000);
      if (remaining > 0) {
        return remaining;
      }
    }
  } catch {
    // Fall back to the backend's documented default lifetime.
  }
  return DEFAULT_SESSION_MAX_AGE_SECONDS;
}

export interface BackendFetchResult {
  ok: boolean;
  status: number;
  bodyText: string;
  contentType: string;
  networkError?: string;
}

export async function backendFetch(
  path: string,
  init: RequestInit & { token?: string | null } = {},
): Promise<BackendFetchResult> {
  const { token, headers, ...rest } = init;
  const url = `${getBackendBaseUrl()}${path.startsWith('/') ? path : `/${path}`}`;
  const requestHeaders = new Headers(headers);
  requestHeaders.set('Accept', 'application/json');
  if (token) {
    requestHeaders.set('Authorization', `Bearer ${token}`);
  }
  try {
    const response = await fetch(url, {
      ...rest,
      headers: requestHeaders,
      cache: 'no-store',
      signal: rest.signal ?? AbortSignal.timeout(30_000),
    });
    const bodyText = await response.text();
    return {
      ok: response.ok,
      status: response.status,
      bodyText,
      contentType: response.headers.get('content-type') ?? 'application/json',
    };
  } catch (error) {
    const message =
      error instanceof Error && error.name === 'TimeoutError'
        ? 'The RehobothWealth API timed out. Please try again.'
        : 'The RehobothWealth API is unreachable. Please try again.';
    return {
      ok: false,
      status: 502,
      bodyText: '',
      contentType: 'application/json',
      networkError: message,
    };
  }
}

export function buildSuccessEnvelope<T>(
  data: T,
  request: { path: string; requestId?: string | null } = { path: '' },
): ApiSuccessResponse<T> {
  return {
    success: true,
    data,
    timestamp: new Date().toISOString(),
    path: request.path,
    requestId: request.requestId ?? null,
  };
}

export function buildErrorEnvelope(options: {
  statusCode: number;
  error: string;
  message: string | string[];
  path: string;
  details?: unknown;
  requestId?: string | null;
}): ApiErrorResponse {
  return {
    success: false,
    statusCode: options.statusCode,
    error: options.error,
    message: options.message,
    ...(options.details !== undefined ? { details: options.details } : {}),
    timestamp: new Date().toISOString(),
    path: options.path,
    requestId: options.requestId ?? null,
  };
}

export function jsonResponse<T>(data: T, init?: ResponseInit): NextResponse {
  return NextResponse.json(data, init);
}

export function errorResponse(options: {
  status: number;
  error: string;
  message: string | string[];
  path: string;
  details?: unknown;
}): NextResponse {
  return NextResponse.json(
    buildErrorEnvelope({
      statusCode: options.status,
      error: options.error,
      message: options.message,
      path: options.path,
      details: options.details,
    }),
    { status: options.status },
  );
}

export function parseJsonSafely(text: string): unknown {
  if (!text) {
    return null;
  }
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return null;
  }
}

export function isSuccessEnvelope(value: unknown): value is ApiSuccessResponse<unknown> {
  return (
    typeof value === 'object' &&
    value !== null &&
    'success' in value &&
    (value as { success?: unknown }).success === true &&
    'data' in value
  );
}

export function isErrorEnvelope(value: unknown): value is ApiErrorResponse {
  return (
    typeof value === 'object' &&
    value !== null &&
    'success' in value &&
    (value as { success?: unknown }).success === false &&
    'message' in value
  );
}

export function clearSessionCookie(response: NextResponse): NextResponse {
  response.cookies.set(SESSION_COOKIE_NAME, '', {
    ...sessionCookieOptions(),
    maxAge: 0,
  });
  return response;
}

export function setSessionCookie(response: NextResponse, token: string): NextResponse {
  response.cookies.set(SESSION_COOKIE_NAME, token, {
    ...sessionCookieOptions(),
    maxAge: getTokenMaxAgeSeconds(token),
  });
  return response;
}
