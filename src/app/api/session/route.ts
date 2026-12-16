import { NextResponse } from 'next/server';
import {
  backendFetch,
  clearSessionCookie,
  errorResponse,
  isSuccessEnvelope,
  parseJsonSafely,
  readSessionToken,
} from '@/lib/api/server';
import type { ApiSuccessResponse, SessionResponse, User, Wallet } from '@/types/api';

const UNAUTHENTICATED: SessionResponse = { authenticated: false, user: null, wallet: null };

export async function GET() {
  const token = await readSessionToken();
  if (!token) {
    return NextResponse.json(UNAUTHENTICATED, { status: 200 });
  }
  const [userResult, walletsResult] = await Promise.all([
    backendFetch('/users/me', { token }),
    backendFetch('/wallets', { token }),
  ]);
  if (userResult.networkError) {
    return errorResponse({
      status: 502,
      error: 'Bad Gateway',
      message: userResult.networkError,
      path: '/api/session',
    });
  }
  if (userResult.status === 401) {
    const response = NextResponse.json(UNAUTHENTICATED, { status: 200 });
    return clearSessionCookie(response);
  }
  if (!userResult.ok) {
    return errorResponse({
      status: userResult.status,
      error: 'Session Error',
      message: 'Could not load the current session from the API.',
      path: '/api/session',
    });
  }
  const userPayload = parseJsonSafely(userResult.bodyText);
  const user = isSuccessEnvelope(userPayload)
    ? (userPayload as ApiSuccessResponse<User>).data
    : null;
  if (!user) {
    return errorResponse({
      status: 502,
      error: 'Bad Gateway',
      message: 'The API returned an unexpected user payload.',
      path: '/api/session',
    });
  }

  let wallet: Wallet | null = null;
  if (walletsResult.ok) {
    const walletsPayload = parseJsonSafely(walletsResult.bodyText);
    if (isSuccessEnvelope(walletsPayload)) {
      const wallets = (walletsPayload as ApiSuccessResponse<Wallet[]>).data;
      wallet = wallets.find((candidate) => candidate.verified) ?? wallets[0] ?? null;
    }
  }

  const session: SessionResponse = { authenticated: true, user, wallet };
  return NextResponse.json(session, { status: 200 });
}
