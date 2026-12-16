# Architecture

## High-level shape

```
Browser
  ├─ React Server Components / Client Components (Next.js App Router)
  ├─ TanStack Query (server state; all queries use typed API helpers)
  ├─ Zustand wallet store (non-sensitive Freighter connection state only)
  └─ same-origin fetches
        ├─ /api/auth/*        → BFF: wallet challenge/login/logout, sets httpOnly cookie
        ├─ /api/session       → BFF: reads cookie, calls backend /users/me + /wallets
        └─ /api/proxy/*       → BFF: authenticated pass-through to BACKEND_API_URL
                                      │
                                      ▼
                              RehobothWealth backend (NestJS)
Stellar
  ├─ Horizon (classic payment submission/verification)
  └─ Soroban RPC (contract simulation, submission, confirmation polling)
```

The browser never receives the backend URL or backend JWT. `BACKEND_API_URL` is read only in
server code (`src/lib/api/server.ts`). The session cookie (`rw_session`) is httpOnly,
SameSite=Lax, Secure in production, and is set by the `/api/auth` route handlers.

## Route groups

- `src/app/page.tsx` — statically rendered landing page wrapped by `PublicShell`. No session
  needed.
- `src/app/(marketing)` — statically rendered About, Features, Security, and Pricing pages with
  the shared public layout. No session needed.
- `src/app/(auth)` — `/connect-wallet`, `/verify`, `/onboarding`. Wallet connection, SEP-53
  challenge signing, and post-verification routing.
- `src/app/(dashboard)` — protected workspace. `layout.tsx` checks the session cookie on the
  server and `AuthGate` verifies the session client-side, handles expiry, and exposes `useAuth()`.
- `src/app/api` — BFF route handlers (`session`, `auth/wallet/challenge`, `auth/wallet/login`,
  `auth/logout`, `proxy/[...path]`).
- `src/proxy.ts` — request proxy that sets security headers/CSP and redirects unauthenticated
  requests for protected paths to `/connect-wallet?next=...` before rendering.

## Feature modules

```
src/features/
  ai/            deterministic answer engine and guardrails
  analytics/     confirmed-activity and net-unit series helpers
  assets/        asset registry filtering helpers
  authentication/ AuthGate, session hook, verify/connect/onboarding views
  notifications/ notification helpers
  portfolio/     portfolio form defaults and payload helpers
  strategies/    strategy catalog filtering helpers
  transactions/  classic payment builder, risk parsing
  vaults/        vault record and on-chain action components
  wallet/        Freighter wrapper, wallet service, connection hook, wallet settings
```

On-chain Stellar/Soroban helpers live under `src/lib/stellar` (reads, prepared writes, simulation,
formatting, hooks, errors), shared hooks under `src/hooks`, and CSV export utilities under
`src/lib/export`.

Shared concerns live under `src/lib` (API client, formatting, validation schemas, export, query
keys, utilities), `src/components` (UI primitives, shared components, layout, navigation, charts,
marketing, and feature UI for dashboard, portfolio, vaults, wallet, transactions, and AI
assistant), `src/providers`, and `src/config` (site metadata, Stellar network/contract config).

## Data flow conventions

- **Backend data:** typed helpers in `src/lib/api/endpoints.ts` call the same-origin BFF; TanStack
  Query keys live in `src/lib/query/keys.ts`. Mutations invalidate the affected keys.
- **On-chain reads:** `src/lib/stellar/onchain.ts` simulates read-only contract calls via
  Soroban RPC and decodes results. Hooks in `src/lib/stellar/hooks.ts` wrap them with
  TanStack Query. On-chain reads are enabled only when the required contract IDs and simulation
  source are configured.
- **On-chain writes:** the frontend builds a Soroban invocation, simulates it to produce an
  assembled transaction XDR, displays a preview (including fees and slippage bounds), asks
  Freighter to sign, submits, and polls for confirmation. No success state is shown before the
  network confirms the transaction.
- **Classic payments:** `src/features/transactions/classic-payment.ts` resolves the asset
  (native, credit asset, or contract token), validates network passphrase and memo byte length,
  builds and signs the payment, then the transaction lifecycle attaches the hash and reconciles
  through the backend.

## Honest data policy

The frontend does not estimate, synthesize, or backfill financial values. Where the backend has
no price feed, history, fee analytics, yield model, or AI endpoint, the UI renders an explicit
unavailable/excluded state. Charts derived from confirmed units are labeled as unit composition,
not fiat allocation. Limitations returned by the backend are rendered verbatim.

## Error handling

- `ApiClientError` carries HTTP status, error code, field messages, request ID, and details.
- Domain-specific parsers (`toOnChainError`, `extractRiskDenial`, `ClassicPaymentError`) convert
  backend/contract errors into human-readable messages without leaking internals.
- 401 responses emit `rw:session-expired` so `AuthGate` clears cached queries and redirects to
  wallet connection with a reason.
- Route-level `error.tsx`, `global-error.tsx`, and `not-found.tsx` provide recovery paths.

## Accessibility & performance

- Skip link, semantic landmarks, keyboard-accessible Radix dialogs/tabs/selects, visible focus
  rings, labeled fields, and live regions for async messages.
- Skeleton/spinner loading states, explicit empty states, retryable error states, and refresh
  actions.
- `optimizePackageImports` for `lucide-react` and `recharts`; route-level code splitting via the
  App Router; no large client data libraries.
