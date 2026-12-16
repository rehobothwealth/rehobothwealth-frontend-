import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { backendFetch, errorResponse } from '@/lib/api/server';
import { STELLAR_ADDRESS_REGEX } from '@/lib/validation/schemas';

const challengeSchema = z.object({
  address: z
    .string()
    .trim()
    .regex(STELLAR_ADDRESS_REGEX, 'address must be a valid Stellar public key'),
});

export async function POST(request: NextRequest) {
  const path = request.nextUrl.pathname;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return errorResponse({
      status: 400,
      error: 'Bad Request',
      message: 'Invalid JSON body.',
      path,
    });
  }
  const parsed = challengeSchema.safeParse(body);
  if (!parsed.success) {
    return errorResponse({
      status: 400,
      error: 'Bad Request',
      message: parsed.error.issues.map((issue) => issue.message),
      path,
    });
  }
  const result = await backendFetch('/auth/wallet/challenge', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(parsed.data),
  });
  if (result.networkError) {
    return errorResponse({ status: 502, error: 'Bad Gateway', message: result.networkError, path });
  }
  return new NextResponse(result.bodyText, {
    status: result.status,
    headers: { 'Content-Type': result.contentType },
  });
}
