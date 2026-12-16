import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import {
  backendFetch,
  buildSuccessEnvelope,
  errorResponse,
  parseJsonSafely,
  setSessionCookie,
} from '@/lib/api/server';
import { STELLAR_ADDRESS_REGEX, UUID_REGEX } from '@/lib/validation/schemas';
import type { ApiSuccessResponse, WalletLoginResponse, WalletSessionResponse } from '@/types/api';

const loginSchema = z.object({
  address: z
    .string()
    .trim()
    .regex(STELLAR_ADDRESS_REGEX, 'address must be a valid Stellar public key'),
  challengeId: z.string().trim().regex(UUID_REGEX, 'challengeId must be a UUID'),
  signature: z.string().trim().min(1, 'signature is required').max(256, 'signature is too long'),
  displayName: z
    .string()
    .trim()
    .min(1, 'displayName cannot be empty')
    .max(100, 'displayName must be 100 characters or fewer')
    .optional(),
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
  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return errorResponse({
      status: 400,
      error: 'Bad Request',
      message: parsed.error.issues.map((issue) => issue.message),
      path,
    });
  }
  const payload: Record<string, unknown> = {
    address: parsed.data.address,
    challengeId: parsed.data.challengeId,
    signature: parsed.data.signature,
  };
  if (parsed.data.displayName) {
    payload.displayName = parsed.data.displayName;
  }
  const result = await backendFetch('/auth/wallet/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (result.networkError) {
    return errorResponse({ status: 502, error: 'Bad Gateway', message: result.networkError, path });
  }
  if (!result.ok) {
    return new NextResponse(result.bodyText, {
      status: result.status,
      headers: { 'Content-Type': result.contentType },
    });
  }
  const parsedResponse = parseJsonSafely(
    result.bodyText,
  ) as ApiSuccessResponse<WalletLoginResponse> | null;
  if (!parsedResponse?.success || !parsedResponse.data?.accessToken) {
    return errorResponse({
      status: 502,
      error: 'Bad Gateway',
      message: 'The authentication service returned an unexpected response.',
      path,
    });
  }
  const { accessToken, ...sessionData } = parsedResponse.data;
  const session: WalletSessionResponse = sessionData;
  const response = NextResponse.json(
    buildSuccessEnvelope(session, { path, requestId: parsedResponse.requestId }),
    { status: 200 },
  );
  return setSessionCookie(response, accessToken);
}
