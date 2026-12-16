# Deployment

## Required runtime

- Node.js >= 22.12 (Docker image uses Node 24 Alpine).
- A deployed RehobothWealth backend reachable at `BACKEND_API_URL`.
- Optional: configured Stellar RPC/Horizon endpoints and contract IDs matching the target network.

## Environment variables

Server-only (set at runtime):
- `BACKEND_API_URL` — e.g. `https://api.example.com/api/v1`

Public (inlined into browser bundles at **build time**; rebuild whenever these change):
- `NEXT_PUBLIC_APP_URL`
- `NEXT_PUBLIC_STELLAR_NETWORK` (`testnet` default; `futurenet`/`mainnet` require explicit
  endpoints and contract IDs)
- `NEXT_PUBLIC_STELLAR_NETWORK_PASSPHRASE`
- `NEXT_PUBLIC_STELLAR_HORIZON_URL`
- `NEXT_PUBLIC_STELLAR_RPC_URL`
- `NEXT_PUBLIC_STELLAR_EXPLORER_TX_URL`
- `NEXT_PUBLIC_STELLAR_SIMULATION_SOURCE`
- `NEXT_PUBLIC_STELLAR_ACCESS_MANAGER_ID`, `..._ASSET_REGISTRY_ID`, `..._FEE_MANAGER_ID`,
  `..._EMERGENCY_MANAGER_ID`, `..._RISK_MANAGER_ID`, `..._STRATEGY_REGISTRY_ID`,
  `..._STRATEGY_EXECUTOR_ID`, `..._YIELD_DISTRIBUTOR_ID`, `..._TREASURY_MANAGER_ID`,
  `..._VAULT_FACTORY_ID`

Never put secrets, private keys, or recovery phrases in `NEXT_PUBLIC_*` variables. Session JWTs
are managed by the server-side BFF in httpOnly cookies.

## Local production run

```bash
npm ci
npm run build
# standalone output: copy static assets beside server if running standalone manually
cp -r .next/static .next/standalone/.next/static
cp -r public .next/standalone/public   # if public/ exists
PORT=3001 HOSTNAME=0.0.0.0 BACKEND_API_URL=http://localhost:3000/api/v1 \
  node .next/standalone/server.js
```

Alternatively `npm run start` (Next warns that standalone output is intended to run via the
standalone server; both work locally).

## Docker

```bash
docker build \
  --build-arg NEXT_PUBLIC_APP_URL=https://wealth.example.com \
  --build-arg NEXT_PUBLIC_STELLAR_NETWORK=testnet \
  -t rehobothwealth-frontend .
docker run --rm -p 3001:3001 \
  -e BACKEND_API_URL=http://host.docker.internal:3000/api/v1 \
  rehobothwealth-frontend
```

`docker-compose.yml` provides a frontend service that can reach a backend on the host or an
existing network:

```bash
BACKEND_API_URL=http://host.docker.internal:3000/api/v1 docker compose up --build
```

The Dockerfile uses a multi-stage build, runs as a non-root user, exposes port 3001, and runs
the Next.js standalone server.

## Reverse proxy / TLS

Terminate TLS in front of the container and forward `X-Forwarded-Proto: https`. Cookies are
marked `Secure` when `NODE_ENV=production`. Ensure the proxy preserves the `Host` header and
forwards WebSocket upgrades if needed (the app itself does not require WebSockets at runtime).

Security headers are set by `src/proxy.ts`:
- `Content-Security-Policy` (scripts allow `'self'` and inline because Next.js prerenders App
  Router pages without per-request nonces; `connect-src` is limited to self plus configured
  Stellar endpoints; `object-src 'none'`, `frame-ancestors 'none'`, `base-uri 'self'`,
  `form-action 'self'`).
- `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`,
  `Referrer-Policy: strict-origin-when-cross-origin`,
  `Permissions-Policy` disabling camera/microphone/geolocation/payment/usb, and HSTS in
  production.

## CI/CD

`.github/workflows/ci.yml` runs on pushes and pull requests:
1. `npm ci`
2. `npm run lint`
3. `npm run typecheck`
4. `npm test`
5. `npm run build`
6. Install Chromium with deps and run `npm run test:e2e`

The e2e suite mocks the BFF in-browser, so CI needs no backend or contract deployment.

## Deployment checklist

- [ ] `BACKEND_API_URL` points at the correct backend environment.
- [ ] `NEXT_PUBLIC_STELLAR_NETWORK` and related endpoints/contract IDs match the intended network
      and were deployed/reviewed; mainnet contracts are not audited by default.
- [ ] `NEXT_PUBLIC_APP_URL` matches the public HTTPS origin.
- [ ] Session cookie requires HTTPS in production.
- [ ] No secrets are present in `NEXT_PUBLIC_*` variables or the client bundle.
- [ ] Monitoring/alerting covers backend and RPC availability; the UI surfaces upstream failures
      as retryable states.
