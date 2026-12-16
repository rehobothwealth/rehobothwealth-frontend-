import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  ApiClientError,
  SESSION_EXPIRED_EVENT,
  apiGet,
  apiPost,
  buildQueryString,
} from '@/lib/api/client';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('API client', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('builds query strings while skipping empty values', () => {
    expect(buildQueryString({ symbol: 'XLM', isActive: true, empty: '', missing: undefined })).toBe(
      '?symbol=XLM&isActive=true',
    );
    expect(buildQueryString({})).toBe('');
  });

  it('unwraps backend success envelopes through the BFF proxy', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(jsonResponse({ success: true, data: [{ id: 'asset-1', symbol: 'XLM' }] }));
    vi.stubGlobal('fetch', fetchMock);

    const result = await apiGet<Array<{ id: string; symbol: string }>>('/assets');

    expect(result).toEqual([{ id: 'asset-1', symbol: 'XLM' }]);
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/proxy/assets',
      expect.objectContaining({ method: 'GET', credentials: 'same-origin', cache: 'no-store' }),
    );
  });

  it('serializes JSON bodies for POST requests', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(jsonResponse({ success: true, data: { ok: true } }));
    vi.stubGlobal('fetch', fetchMock);

    await apiPost('/wallets', { address: 'G...' });

    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(init.method).toBe('POST');
    expect(init.body).toBe(JSON.stringify({ address: 'G...' }));
    expect((init.headers as Headers).get('Content-Type')).toBe('application/json');
  });

  it('surfaces structured validation errors as ApiClientError', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse(
        {
          statusCode: 400,
          error: 'Bad Request',
          message: ['amount must be positive', 'assetSymbol should not be empty'],
          details: { field: 'amount' },
          requestId: 'req-123',
        },
        400,
      ),
    );
    vi.stubGlobal('fetch', fetchMock);

    await expect(apiPost('/transactions', {})).rejects.toMatchObject({
      name: 'ApiClientError',
      status: 400,
      fieldMessages: ['amount must be positive', 'assetSymbol should not be empty'],
      details: { field: 'amount' },
      requestId: 'req-123',
    });
  });

  it('emits the session-expired event on 401 and uses an expiry message', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(jsonResponse({ error: 'Unauthorized', message: 'jwt expired' }, 401));
    vi.stubGlobal('fetch', fetchMock);
    const listener = vi.fn();
    window.addEventListener(SESSION_EXPIRED_EVENT, listener);

    await expect(apiGet('/users/me')).rejects.toMatchObject({
      status: 401,
      message: 'Your session has expired. Reconnect your wallet to continue.',
    });
    expect(listener).toHaveBeenCalledTimes(1);
    window.removeEventListener(SESSION_EXPIRED_EVENT, listener);
  });

  it('reports network failures as status 0 NETWORK_ERROR', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));

    const error = await apiGet('/assets').catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(ApiClientError);
    expect(error).toMatchObject({
      status: 0,
      code: 'NETWORK_ERROR',
    });
  });
});
