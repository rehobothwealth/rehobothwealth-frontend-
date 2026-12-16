# RehobothWealth Frontend

Non-custodial, AI-assisted decentralized wealth management interface for Stellar and Soroban.

RehobothWealth gives users one calm workspace to verify wallet ownership, inspect backend
records, read live Soroban vault state, prepare and authorize transactions, and understand every
number's origin. The frontend never fabricates balances, APYs, prices, or performance, and every
financial action is signed inside the user's Freighter wallet.

> **Honest status:** This repository is a production-oriented frontend, but several backend
> capabilities do not exist yet and the smart contracts are deployed on **Stellar Testnet only
> and have not been independently audited**. The UI states these limitations explicitly instead
> of hiding them. See [Known limitations](#known-limitations).

## Stack

- Next.js 16 App Router, React 19, TypeScript (strict)
- Tailwind CSS 4, Radix UI primitives, Lucide icons, Recharts
- TanStack Query, Zustand, React Hook Form, Zod
- `@stellar/stellar-sdk` and `@stellar/freighter-api`
- Vitest + Testing Library and Playwright

## Quick start

Requirements: Node.js >= 22.12 and npm. A running RehobothWealth backend is needed for
authenticated data; the public site and mocked end-to-end suite run without it.

```bash
npm install
cp .env.example .env.local
npm run dev          # http://localhost:3001
```

The backend default is `http://localhost:3000/api/v1` (`BACKEND_API_URL`). The browser only talks
to this app's same-origin BFF routes; the backend URL is never exposed to the client.

### Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the Next.js dev server on port 3001 |
| `npm run build` | Production build (`output: standalone`) |
| `npm run start` | Start the built app with `next start` |
| `npm run lint` | ESLint (Next.js flat config) |
| `npm run typecheck` | TypeScript with `--noEmit` |
| `npm test` | Vitest unit/component suite |
| `npm run test:e2e` | Playwright journeys (builds, starts the app, mocks the BFF) |
| `npm run format:check` | Prettier check |

## Features

- **Public site:** Landing, About, Features, Security, and Pricing pages that document real
  capabilities, data sources, and unavailable integrations. No audit claims are made.
- **Wallet authentication:** Freighter connect, live network detection/validation, SEP-53
  message signature over a backend nonce, backend verification, and an httpOnly session cookie.
- **Protected dashboard:** Confirmed net token units, lifecycle counts, recent transactions,
  unread notifications, on-chain vault positions, refresh/loading/empty/error states, and an
  explicit warning that fiat valuations and performance charts are unavailable.
- **Portfolios & assets:** Portfolio CRUD (backend bookkeeping groups), asset registry browsing
  and detail pages, per-portfolio analytics, and clear separation of backend metadata from
  on-chain asset registry entries.
- **Soroban vaults:** Discovery from the on-chain VaultFactory, live vault info, fee/risk/reward
  reads, deposit/withdraw/claim simulation previews with slippage guards, Freighter signing,
  on-chain submission, and confirmation polling. Success is never claimed before confirmation.
- **Transactions:** Create pending intents, authorize through the backend risk engine, build and
  sign classic Stellar payments, attach hashes, reconcile against Horizon, and track
  PENDING → AUTHORIZED → SUBMITTED → CONFIRMED / FAILED / CANCELLED states with explorer links.
  Classic deposit/withdrawal request rails are supported by the typed client.
- **Strategies & analytics:** Strategy catalog/detail metadata clearly labeled as backend
  metadata, plus lifecycle breakdowns, confirmed net units, unit-only allocation charts, and
  CSV exports. No invented valuations, APY, or history.
- **AI assistant:** A transparent local deterministic explainer using fetched data. It cites
  sources and timestamps, marks unavailable metrics, attaches required authorization to every
  suggestion, and cannot sign, submit, approve, or modify anything. Generative AI endpoints are
  not implemented in the backend.
- **Notifications & settings:** In-app notification inbox with SENT → READ marking, wallet list
  with ownership verification, profile/session details, network and contract transparency,
  appearance selector, and secure sign-out.

## Architecture

```
src/
  app/            App Router pages, BFF route handlers, global styles
    (marketing)/  Public marketing pages (about, features, security, pricing)
    (auth)/       Connect, verify, onboarding
    (dashboard)/  Protected application pages
    api/          Same-origin session, auth, and backend proxy routes
  components/     UI primitives, layout/navigation, feature UI (dashboard, portfolio,
                  vaults, wallet, transactions, ai-assistant), charts, shared components
  config/         Site, Stellar network, and contract configuration
  features/       Feature modules (authentication, wallet, portfolio, assets, vaults,
                  strategies, transactions, analytics, ai)
  hooks/          Shared React hooks
  lib/            API client, Stellar/Soroban helpers, formatting, validation, utilities
  providers/      App-wide providers (query, theme, toasts)
  stores/         Zustand wallet store
  types/          Shared API and domain types
public/           Images, icons, and logos
tests/            Vitest unit/integration suites and Playwright e2e specs
docs/             Architecture, API, wallet/contract, design, testing, deployment notes
```

Key documents:

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)
- [docs/API_INTEGRATION.md](docs/API_INTEGRATION.md)
- [docs/WALLET_INTEGRATION.md](docs/WALLET_INTEGRATION.md)
- [docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md)
- [docs/TESTING.md](docs/TESTING.md)
- [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)

## Security model

- The frontend **never requests or stores secret keys or recovery phrases**.
- A wallet address is never trusted without backend-issued challenge signature verification.
- Sessions are backend JWTs stored only in an httpOnly, SameSite cookie; browser storage never
  contains tokens or keys.
- Every transaction is built/simulated, shown for review, and signed inside Freighter. Frontend
  validation never replaces backend risk validation or smart-contract checks.
- The backend proxy forwards only to documented backend paths and never exposes the backend URL
  or arbitrary headers.
- CSP, X-Frame-Options, Referrer-Policy, Permissions-Policy, and HSTS (production) headers are set
  in `src/proxy.ts`. Note that `script-src` allows inline scripts because Next.js prerenders App
  Router pages without per-request nonces; all other directives remain restrictive.
- No independent security audit has been completed for this frontend, backend, or contracts.

## Known limitations

These are real gaps, shown honestly in the interface:

- No market price, FX, historical performance, fee analytics, or rewards-history APIs are
  integrated. Values are confirmed token units, never fabricated fiat estimates.
- The backend exposes no AI HTTP endpoints. The assistant is local and deterministic.
- Smart contracts are deployed on Stellar Testnet only and are not independently audited.
- Direct Soroban vault actions are confirmed on-chain and are not written into backend classic
  transaction history.
- The backend has no profile-update endpoint, no notification preference endpoints, no channel
  delivery beyond in-app notifications, and no session management/MFA endpoints.
- No fiat on-ramp, off-ramp, or DEX trading interface is provided.

## Environment variables

See [.env.example](.env.example). Server-only: `BACKEND_API_URL`. Public build-time values:
`NEXT_PUBLIC_APP_URL`, Stellar network/RPC/Horizon/passphrase/explorer/simulation source, and the
ten contract ID overrides. **Never put secrets in `NEXT_PUBLIC_*` variables.**

## Testing

```bash
npm test             # Vitest: 16 files, 65 tests
npm run test:e2e     # Playwright: 13 browser journeys against mocked BFF routes
```

Playwright requires a Chromium browser: `npx playwright install chromium` (add `--with-deps` on
fresh Linux). The e2e suite mocks `/api/session` and `/api/proxy/**`, so it does not need the
backend or Freighter extension. See [docs/TESTING.md](docs/TESTING.md).

## Deployment

A multi-stage `Dockerfile`, `docker-compose.yml`, and GitHub Actions CI workflow are included.
Remember that `NEXT_PUBLIC_*` variables are baked in at build time. See
[docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

## Repositories

- Frontend: https://github.com/rehobothwealth/rehobothwealth-frontend-
- Backend: https://github.com/rehobothwealth/rehobothwealth-backend-
- Smart contracts: https://github.com/rehobothwealth/rehobothwealth-smartcontract

## License

MIT — see [LICENSE](LICENSE).
