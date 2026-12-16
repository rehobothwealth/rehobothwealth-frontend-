import type { ApiErrorResponse, ApiSuccessResponse, SessionResponse } from '@/types/api';

export const SESSION_EXPIRED_EVENT = 'rw:session-expired';

export class ApiClientError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: unknown;
  readonly requestId: string | null;
  readonly fieldMessages: string[];

  constructor(options: {
    message: string;
    status: number;
    code?: string;
    details?: unknown;
    requestId?: string | null;
    fieldMessages?: string[];
  }) {
    super(options.message);
    this.name = 'ApiClientError';
    this.status = options.status;
    this.code = options.code ?? 'API_ERROR';
    this.details = options.details;
    this.requestId = options.requestId ?? null;
    this.fieldMessages = options.fieldMessages ?? [];
  }
}

type QueryValue = string | number | boolean | null | undefined;

export function buildQueryString(params: Record<string, QueryValue>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === null || value === undefined || value === '') {
      continue;
    }
    search.set(key, String(value));
  }
  const query = search.toString();
  return query ? `?${query}` : '';
}

interface ApiRequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  body?: unknown;
  signal?: AbortSignal;
  headers?: HeadersInit;
  skipSessionExpiryEvent?: boolean;
}

function resolveUrl(path: string): string {
  if (path.startsWith('/api/')) {
    return path;
  }
  return `/api/proxy${path.startsWith('/') ? path : `/${path}`}`;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readErrorMessage(payload: unknown): {
  message: string;
  fieldMessages: string[];
  code?: string;
  details?: unknown;
  requestId?: string | null;
} {
  if (isRecord(payload)) {
    const errorPayload = payload as Partial<ApiErrorResponse>;
    const rawMessage = errorPayload.message;
    const fieldMessages = Array.isArray(rawMessage)
      ? rawMessage.map(String)
      : typeof rawMessage === 'string'
        ? [rawMessage]
        : [];
    const message = fieldMessages.join(' ') || errorPayload.error || 'The request failed.';
    return {
      message,
      fieldMessages,
      code: typeof errorPayload.error === 'string' ? errorPayload.error : undefined,
      details: errorPayload.details,
      requestId: typeof errorPayload.requestId === 'string' ? errorPayload.requestId : null,
    };
  }
  return { message: 'The request failed.', fieldMessages: [] };
}

function notifySessionExpired(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(SESSION_EXPIRED_EVENT));
  }
}

export async function apiRequest<T>(path: string, options: ApiRequestOptions = {}): Promise<T> {
  const { method = 'GET', body, signal, headers, skipSessionExpiryEvent = false } = options;
  const requestHeaders = new Headers(headers);
  requestHeaders.set('Accept', 'application/json');
  let serializedBody: string | undefined;
  if (body !== undefined) {
    requestHeaders.set('Content-Type', 'application/json');
    serializedBody = JSON.stringify(body);
  }

  let response: Response;
  try {
    response = await fetch(resolveUrl(path), {
      method,
      headers: requestHeaders,
      body: serializedBody,
      credentials: 'same-origin',
      signal,
      cache: 'no-store',
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw error;
    }
    throw new ApiClientError({
      status: 0,
      code: 'NETWORK_ERROR',
      message: 'Could not reach the RehobothWealth API. Check your connection and try again.',
    });
  }

  const text = await response.text();
  let payload: unknown = null;
  if (text) {
    try {
      payload = JSON.parse(text) as unknown;
    } catch {
      payload = null;
    }
  }

  const isSuccess =
    isRecord(payload) && (payload as { success?: unknown }).success === true && 'data' in payload;

  if (!response.ok) {
    if (response.status === 401 && !skipSessionExpiryEvent) {
      notifySessionExpired();
    }
    const parsed = readErrorMessage(payload);
    throw new ApiClientError({
      status: response.status,
      message:
        response.status === 401
          ? 'Your session has expired. Reconnect your wallet to continue.'
          : parsed.message || `Request failed with status ${response.status}.`,
      code: parsed.code,
      details: parsed.details,
      requestId: parsed.requestId,
      fieldMessages: parsed.fieldMessages,
    });
  }

  if (isSuccess) {
    return (payload as ApiSuccessResponse<T>).data;
  }
  return payload as T;
}

export function apiGet<T>(
  path: string,
  options: Omit<ApiRequestOptions, 'method' | 'body'> = {},
): Promise<T> {
  return apiRequest<T>(path, { ...options, method: 'GET' });
}

export function apiPost<T>(
  path: string,
  body?: unknown,
  options: Omit<ApiRequestOptions, 'method' | 'body'> = {},
): Promise<T> {
  return apiRequest<T>(path, { ...options, method: 'POST', body: body ?? {} });
}

export function apiPatch<T>(
  path: string,
  body: unknown,
  options: Omit<ApiRequestOptions, 'method' | 'body'> = {},
): Promise<T> {
  return apiRequest<T>(path, { ...options, method: 'PATCH', body });
}

export function apiDelete<T>(
  path: string,
  options: Omit<ApiRequestOptions, 'method' | 'body'> = {},
): Promise<T> {
  return apiRequest<T>(path, { ...options, method: 'DELETE' });
}

export async function fetchSession(signal?: AbortSignal): Promise<SessionResponse> {
  let response: Response;
  try {
    response = await fetch('/api/session', {
      method: 'GET',
      credentials: 'same-origin',
      cache: 'no-store',
      headers: { Accept: 'application/json' },
      signal,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw error;
    }
    throw new ApiClientError({
      status: 0,
      code: 'NETWORK_ERROR',
      message: 'Could not verify your session. Check your connection and try again.',
    });
  }
  if (!response.ok) {
    throw new ApiClientError({
      status: response.status,
      code: 'SESSION_ERROR',
      message: 'Could not verify your session. Please try again.',
    });
  }
  return (await response.json()) as SessionResponse;
}
