# Backend API integration

All requests originate from `src/lib/api/endpoints.ts` and go through `src/lib/api/client.ts`.
Paths listed below are backend paths; the browser requests them through the BFF at
`/api/proxy/<path>` (or `/api/auth/*` for session establishment). Responses are expected to use
the backend envelope `{ success: true, data }` or `{ success: false, error, message, details }`.
The client also tolerates unwrapped JSON payloads.

## Session and auth BFF routes

| Frontend route | Behavior |
| --- | --- |
| `POST /api/auth/wallet/challenge` | Requests a nonce challenge from the backend. |
| `POST /api/auth/wallet/login` | Verifies the signed challenge with the backend, sets the httpOnly `rw_session` cookie. |
| `POST /api/auth/logout` | Clears the session cookie. |
| `GET /api/session` | Reads cookie, calls `GET /users/me` and `GET /wallets`, returns `{ authenticated, user, wallet }`. |

## Documented backend endpoints used

### Users & wallets
- `GET /users/me`
- `GET /wallets`, `GET /wallets/:id`, `POST /wallets`
- `POST /wallets/:id/challenge`, `POST /wallets/:id/verify` (signature-based ownership verification)

### Assets, portfolios, vault records, strategies
- `GET /assets`, `GET /assets/:id`
- `GET /portfolios`, `GET /portfolios/:id`, `POST /portfolios`, `PATCH /portfolios/:id`,
  `DELETE /portfolios/:id`
- `GET /vaults`, `GET /vaults/:id`, `POST /vaults`, `PATCH /vaults/:id`, `DELETE /vaults/:id`
  (backend bookkeeping vault records, distinct from Soroban vaults)
- `GET /strategies`, `GET /strategies/:id` (metadata only)

### Transactions and classic rails
- `GET /transactions`, `GET /transactions/:id`, `POST /transactions`
- `POST /transactions/:id/authorize`, `/submit`, `/reconcile`, `/cancel`, `DELETE /transactions/:id`
- `GET /deposits`, `GET /deposits/:id`, `POST /deposits`,
  `POST /deposits/:id/submit`, `/reconcile`, `/cancel`
- `GET /withdrawals`, `GET /withdrawals/:id`, `POST /withdrawals`,
  `POST /withdrawals/:id/authorize`, `/submit`, `/reconcile`, `/cancel`

Risk decisions are returned by the backend on authorize; a denied authorization (422) includes
`details = { reasons, decision }`, parsed defensively by `src/features/transactions/risk.ts`.

### Analytics and notifications
- `GET /analytics/overview`
- `GET /analytics/portfolio/:portfolioId`
- `GET /notifications`, `GET /notifications/:id`, `POST /notifications/:id/read`
  (only `SENT → READ` is allowed; a 409 is surfaced to the user)

There are no invented endpoints. If a backend endpoint is not listed above, the frontend does
not call it.

## Backend capabilities that are explicitly unavailable

These are verified gaps in the current backend and are surfaced in the UI rather than mocked:

- **Generative AI:** The backend has an internal AI module but exposes no AI HTTP endpoints. The
  assistant runs locally with deterministic rules over fetched data.
- **Market data / valuation / performance / fees / rewards history:** No price, FX, historical
  time-series, fee analytics, or reward history endpoints exist. The UI reports confirmed token
  units only and marks valuation and performance unavailable.
- **Profile editing:** Only `GET /users/me` exists; the profile section is read-only.
- **Notification preferences and channels:** No preference endpoints; notifications are in-app
  only. There is no create/delete/bulk-action endpoint.
- **Session management / MFA / account deletion:** Not provided.
- **Transaction execution on Stellar:** The backend never builds, signs, or submits Stellar
  transactions. The frontend prepares and signs them with Freighter and submits to Horizon or
  Soroban RPC, then reports hashes back to backend reconcile endpoints where applicable.

## Configuration

- `BACKEND_API_URL` (server-only): backend base URL, default `http://localhost:3000/api/v1`.
- `NEXT_PUBLIC_APP_URL`: public origin for metadata/links.

## Error handling expectations

- 400/422 responses with field arrays are surfaced as messages and per-field errors where forms
  support them.
- 401 clears the session state and redirects to `/connect-wallet` with an expiry reason.
- 409 notifications are explained as state conflicts, not generic failures.
- 5xx/network errors show retryable error states with the request preserved.
