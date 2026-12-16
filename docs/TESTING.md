# Testing

## Unit and component tests (Vitest)

Runner: Vitest with jsdom, React Testing Library, jest-dom, and a shared setup file
(`tests/setup.ts`) that clears browser storage between tests and polyfills `matchMedia`,
`ResizeObserver`, and `scrollIntoView`.

```bash
npm test
```

Coverage (16 files, 65 tests):

Unit tests (`tests/unit/`):

- `amount.test.ts` — base-unit conversion, amount formatting, signed amounts, share price guards.
- `api-client.test.ts` — query string building, success envelopes, JSON bodies, structured API
  errors, 401 session-expiry event, network failures.
- `schemas.test.ts` — Stellar public keys, positive amounts, memo limits.
- `classic-payment.test.ts` — asset resolution, fee, memo byte limits, error messaging.
- `risk.test.ts` — defensive risk-denial parsing.
- `assistant.test.ts` — deterministic answers, unavailable-metric refusal, metadata-only
  strategies, recommendations with authorization fields, disclaimer.
- `wallet-service.test.ts` — network validation, mismatch, rejection, connect/disconnect, silent
  sync.
- `asset-filters.test.ts` — asset network collection, type/status/network/search filters.
- `strategy-filters.test.ts` — category collection, status/category/search filters.
- `portfolio-form.test.ts` — portfolio form defaults and payload normalization.
- `analytics-series.test.ts` — confirmed activity and positive net-unit series building.

Integration/component tests (`tests/integration/`):

- `auth-gate.test.tsx` — redirect for unauthenticated users, authenticated rendering, session
  error retry state.
- `ai-assistant-page.test.tsx` — guardrail notice, cited answers, recommendations, clearing
  session history.
- `notifications-page.test.tsx` — SENT-only mark-read, 409 conflict, retry, empty state.
- `portfolio-form-dialog.test.tsx` — validation, create, update, backend error handling.
- `transaction-form-dialog.test.tsx` — transfer destination requirement, payload normalization,
  error handling.

Tests mock API endpoints and browser APIs; no real backend or Freighter extension is needed.

## End-to-end tests (Playwright)

Config: `playwright.config.ts` (Chromium, base URL `http://127.0.0.1:3001`). The web server
command builds and starts the production app. Tests intercept same-origin `/api/session` and
`/api/proxy/**` requests with deterministic fixtures and set an `rw_session` cookie when testing
protected routes, so the backend and Freighter are not required.

```bash
npx playwright install --with-deps chromium   # first run on Linux
npm run test:e2e
```

Specs (13 tests):

- `tests/e2e/public.spec.ts` — landing/branding, public navigation, wallet CTA, 404.
- `tests/e2e/protected-routes.spec.ts` — unauthenticated redirects with preserved `next` path,
  session failure retry state.
- `tests/e2e/dashboard.spec.ts` — dashboard data honesty, analytics error state, CSV export
  control, AI assistant cited answer and recommendation flow, notification mark-read, settings
  network/appearance/security tabs, portfolio creation dialog.

The e2e tests run against the production build, which also validates CSP/security headers and
client hydration (including the nonce-free CSP reason documented in `src/proxy.ts`).

## Manual checks for flows requiring Freighter

Real wallet signing requires the Freighter browser extension on the matching Stellar network.
Those flows cannot be automated without an extension-backed browser profile; verify manually:

1. Connect wallet on testnet, confirm network mismatch is rejected.
2. Sign the auth challenge and confirm the session cookie is httpOnly.
3. Create a transaction intent, run risk authorization (including a denied case), sign and submit
   a classic payment, attach the hash, reconcile, and observe confirmation/failure status.
4. On a vault page, preview deposit/withdraw with simulation fees and slippage bounds, sign,
   submit, and verify confirmation polling and explorer link.
