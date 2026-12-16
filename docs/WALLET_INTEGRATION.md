# Wallet, network, and Soroban contracts

## Freighter integration

`src/features/wallet/freighter.ts` wraps `@stellar/freighter-api`:

- `requestWalletAccess()` — prompts for account access and returns address, network name,
  passphrase, and URLs.
- `getSilentWallet()` — checks whether access was already granted.
- `signAuthChallenge(message, address)` — SEP-53 message signing for the backend nonce challenge.
- `signTransactionWithWallet(xdr, address)` — signs a base64 transaction XDR; the frontend never
  handles secret keys or recovery phrases.

`src/features/wallet/wallet-service.ts` normalizes results and validates the active network
passphrase against `STELLAR_NETWORK.networkPassphrase`. Connecting while Freighter is on a
different network produces an explicit `network_mismatch` state instead of silently connecting.

## Authentication flow

1. `/connect-wallet` detects Freighter, connects, validates the network, and routes to `/verify`.
2. `/verify` requests a nonce challenge (`POST /api/auth/wallet/challenge`), signs the message
   with Freighter, and submits the signature and address to `POST /api/auth/wallet/login`.
3. On success the BFF stores the backend JWT in the httpOnly `rw_session` cookie and the user is
   routed to the sanitized `next` path (default `/dashboard`).
4. Protected routes verify the session through `AuthGate`; cached data is cleared on sign-out or
   session expiry.

The wallet address supplied by the client is never trusted until the backend verifies the
signature over its nonce challenge.

## Active network transparency

`src/config/stellar.ts` defines:

- Default network: `NEXT_PUBLIC_STELLAR_NETWORK=testnet`.
- Verified testnet deployment IDs (from `rehobothwealth-smartcontract/deployments/testnet/contracts.json`,
  deployed `2026-12-15T23:49:36Z`), including:
  - Vault Factory: `CD3R6DXUF3KS6XHZYW4UKQRHONGR32KUJMSLDCAHJQUIA24OD4PZLYIJ`
  - Asset Registry: `CBIT74IMJFDTXKB4FM7U6D67CNUWWPWV573DMH6DXGQHBJWQFPJMJRHX`
  - Simulation source: `GDVWAKIBN6V6VT3GALDQ4KEQMG5PX745WGEFN3H4WCKRQB5HMGJX5QLL`
- Mainnet/futurenet have no built-in contract IDs; IDs must be explicitly supplied through
  environment variables after review. The UI never claims a deployment is audited.

`NetworkBadge` and `NetworkNotice` surface the active network and testnet warnings throughout the
public/auth pages and dashboard shell. Settings → Network lists all contract IDs with explorer
links and marks unconfigured contracts.

## Soroban contract interfaces used

`src/lib/stellar/onchain.ts` invokes only methods that exist in the deployed contracts:

**Read-only simulation reads**
- VaultFactory: `get_vault_count`, `get_vaults`, `get_vault_record`
- Vault: `get_vault_info`, `get_user_shares`, `get_user_position`, `get_strategy_ids`,
  `get_strategy_position`
- AssetRegistry: `get_asset`
- FeeManager: `get_fee_config`
- RiskManager: `get_effective_limits`
- YieldDistributor: `get_pool`, `get_claimable`
- StrategyRegistry: `get_strategy`, `get_strategy_count`

**Prepared state-changing invocations (simulate → user signs in Freighter → submit → poll)**
- Vault `deposit(user, amount, min_shares)`
- Vault `withdraw(user, shares, min_assets_out)`
- YieldDistributor `claim(user, vault)`

Transaction preparation simulates the invocation, assembles fees from the simulation, returns the
prepared XDR, and rejects simulations that require manual ledger-entry restoration. Submission
polls Soroban RPC `getTransaction` until confirmation or failure; success is displayed only after
confirmation and includes an explorer link.

## Read vs write separation

- On-chain vault data is read live from Soroban RPC and is separate from backend `vaults`
  bookkeeping records.
- Classic Stellar payments (deposits, withdrawals, transfers) flow through backend transaction
  intents/risk checks and Horizon submission/reconciliation.
- Direct Soroban vault actions are not recorded in backend classic transaction history; the UI
  says so.

## Safety rules enforced in the frontend

- No contract ID or method is fabricated; calls are enabled only when configuration and
  simulation source exist.
- Asset registry contracts are not invoked as classic assets unless resolved as contract tokens;
  classic payments validate issuer/asset metadata.
- Memo limits are validated (28-byte classic text memo; 256-char backend memo).
- Slippage bounds (`min_shares` / `min_assets_out`) are computed and shown before signing.
- Withdrawals remain available when deposits/vault are paused where contract state allows.
