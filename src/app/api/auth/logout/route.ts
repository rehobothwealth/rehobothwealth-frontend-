import { NextResponse } from 'next/server';
import { buildSuccessEnvelope, clearSessionCookie } from '@/lib/api/server';

export async function POST() {
  const response = NextResponse.json(
    buildSuccessEnvelope({ loggedOut: true }, { path: '/api/auth/logout' }),
  );
  return clearSessionCookie(response);
}
