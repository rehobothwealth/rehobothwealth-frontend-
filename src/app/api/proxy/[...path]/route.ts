import { NextResponse, type NextRequest } from 'next/server';
import {
  backendFetch,
  buildErrorEnvelope,
  clearSessionCookie,
  readSessionToken,
} from '@/lib/api/server';

const ALLOWED_METHODS = new Set(['GET', 'POST', 'PATCH', 'PUT', 'DELETE']);

interface RouteContext {
  params: Promise<{ path: string[] }>;
}

async function handleProxy(request: NextRequest, context: RouteContext, method: string) {
  const requestPath = request.nextUrl.pathname;
  const token = await readSessionToken();
  if (!token) {
    return NextResponse.json(
      buildErrorEnvelope({
        statusCode: 401,
        error: 'Unauthorized',
        message: 'Authentication is required.',
        path: requestPath,
      }),
      { status: 401 },
    );
  }
  const { path } = await context.params;
  if (
    !Array.isArray(path) ||
    path.length === 0 ||
    path.some(
      (segment) =>
        segment === '' ||
        segment === '.' ||
        segment === '..' ||
        segment.includes('/') ||
        segment.includes('\\'),
    )
  ) {
    return NextResponse.json(
      buildErrorEnvelope({
        statusCode: 400,
        error: 'Bad Request',
        message: 'Invalid API path.',
        path: requestPath,
      }),
      { status: 400 },
    );
  }
  const encodedPath = path.map((segment) => encodeURIComponent(segment)).join('/');
  const target = `/${encodedPath}${request.nextUrl.search}`;
  const headers = new Headers();
  const contentType = request.headers.get('content-type');
  if (contentType) {
    headers.set('Content-Type', contentType);
  }
  let body: string | undefined;
  if (method !== 'GET') {
    const text = await request.text();
    if (text) {
      body = text;
      if (!contentType) {
        headers.set('Content-Type', 'application/json');
      }
    }
  }
  const result = await backendFetch(target, { method, headers, body, token });
  if (result.networkError) {
    return NextResponse.json(
      buildErrorEnvelope({
        statusCode: 502,
        error: 'Bad Gateway',
        message: result.networkError,
        path: requestPath,
      }),
      { status: 502 },
    );
  }
  const response = new NextResponse(result.bodyText || null, {
    status: result.status,
    headers: { 'Content-Type': result.contentType },
  });
  if (result.status === 401) {
    clearSessionCookie(response);
  }
  return response;
}

export function GET(request: NextRequest, context: RouteContext) {
  return handleProxy(request, context, 'GET');
}

export function POST(request: NextRequest, context: RouteContext) {
  return handleProxy(request, context, 'POST');
}

export function PATCH(request: NextRequest, context: RouteContext) {
  return handleProxy(request, context, 'PATCH');
}

export function PUT(request: NextRequest, context: RouteContext) {
  return handleProxy(request, context, 'PUT');
}

export function DELETE(request: NextRequest, context: RouteContext) {
  return handleProxy(request, context, 'DELETE');
}

export function OPTIONS() {
  return new NextResponse(null, {
    status: 405,
    headers: { Allow: [...ALLOWED_METHODS].join(', ') },
  });
}
