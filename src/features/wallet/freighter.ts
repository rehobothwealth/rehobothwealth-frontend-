import { STELLAR_NETWORK } from '@/config/stellar';
import { STELLAR_ADDRESS_REGEX } from '@/lib/validation/schemas';

export class WalletError extends Error {
  readonly code?: string;

  constructor(message: string, code?: string) {
    super(message);
    this.name = 'WalletError';
    this.code = code;
  }
}

export interface ConnectedWallet {
  address: string;
  network: string;
  networkUrl: string;
  networkPassphrase: string;
  sorobanRpcUrl: string | null;
}

async function loadFreighter() {
  return import('@stellar/freighter-api');
}

function readFreighterError(response: {
  error?: { message?: string; code?: number };
}): string | null {
  if (!response.error) {
    return null;
  }
  const message = response.error.message?.trim();
  if (message) {
    return message;
  }
  return 'Freighter could not complete the request.';
}

function assertAddress(address: string | undefined | null): string {
  const trimmed = address?.trim() ?? '';
  if (!STELLAR_ADDRESS_REGEX.test(trimmed)) {
    throw new WalletError(
      'Freighter did not return a valid Stellar public address.',
      'INVALID_ADDRESS',
    );
  }
  return trimmed;
}

export async function isFreighterInstalled(): Promise<boolean> {
  try {
    const freighter = await loadFreighter();
    const result = await freighter.isConnected();
    if (result.error) {
      return false;
    }
    return Boolean(result.isConnected);
  } catch {
    return false;
  }
}

export async function requestWalletAccess(): Promise<ConnectedWallet> {
  let freighter: Awaited<ReturnType<typeof loadFreighter>>;
  try {
    freighter = await loadFreighter();
  } catch {
    throw new WalletError(
      'Freighter could not be loaded. Install the Freighter extension and reload the page.',
      'NOT_INSTALLED',
    );
  }
  const installed = await freighter.isConnected();
  if (installed.error || !installed.isConnected) {
    throw new WalletError(
      'Freighter extension was not detected. Install or enable Freighter, then reload the page.',
      'NOT_INSTALLED',
    );
  }
  const access = await freighter.requestAccess();
  const accessError = readFreighterError(access);
  if (accessError) {
    throw new WalletError(accessError, 'ACCESS_DENIED');
  }
  const address = assertAddress(access.address);

  const details = await freighter.getNetworkDetails();
  const networkError = readFreighterError(details);
  if (networkError) {
    throw new WalletError(networkError, 'NETWORK_ERROR');
  }
  return {
    address,
    network: details.network,
    networkUrl: details.networkUrl,
    networkPassphrase: details.networkPassphrase,
    sorobanRpcUrl: details.sorobanRpcUrl ?? null,
  };
}

export async function getSilentWallet(): Promise<ConnectedWallet | null> {
  try {
    const freighter = await loadFreighter();
    const connected = await freighter.isConnected();
    if (connected.error || !connected.isConnected) {
      return null;
    }
    const addressResult = await freighter.getAddress();
    if (addressResult.error || !STELLAR_ADDRESS_REGEX.test(addressResult.address?.trim() ?? '')) {
      return null;
    }
    const details = await freighter.getNetworkDetails();
    if (details.error) {
      return null;
    }
    return {
      address: addressResult.address.trim(),
      network: details.network,
      networkUrl: details.networkUrl,
      networkPassphrase: details.networkPassphrase,
      sorobanRpcUrl: details.sorobanRpcUrl ?? null,
    };
  } catch {
    return null;
  }
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary);
}

function base64ToBytes(value: string): Uint8Array {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return bytes;
}

function hexToBytes(value: string): Uint8Array {
  const bytes = new Uint8Array(value.length / 2);
  for (let index = 0; index < bytes.length; index += 1) {
    bytes[index] = Number.parseInt(value.slice(index * 2, index * 2 + 2), 16);
  }
  return bytes;
}

function normalizeSignature(raw: unknown): string {
  let bytes: Uint8Array | null = null;
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (/^[0-9a-fA-F]{128}$/.test(trimmed)) {
      bytes = hexToBytes(trimmed);
    } else {
      try {
        bytes = base64ToBytes(trimmed);
      } catch {
        bytes = null;
      }
      if (!bytes || bytes.length !== 64) {
        if (trimmed.length === 64) {
          const charBytes = new Uint8Array(trimmed.length);
          for (let index = 0; index < trimmed.length; index += 1) {
            const code = trimmed.charCodeAt(index);
            if (code > 255) {
              bytes = null;
              break;
            }
            charBytes[index] = code;
          }
          if (charBytes.length === 64) {
            bytes = charBytes;
          }
        }
      }
    }
  } else if (raw instanceof ArrayBuffer) {
    bytes = new Uint8Array(raw);
  } else if (ArrayBuffer.isView(raw)) {
    bytes = new Uint8Array(raw.buffer, raw.byteOffset, raw.byteLength);
  } else if (
    typeof raw === 'object' &&
    raw !== null &&
    'data' in raw &&
    Array.isArray((raw as { data?: unknown }).data)
  ) {
    bytes = Uint8Array.from((raw as { data: number[] }).data);
  }

  if (!bytes || bytes.length !== 64) {
    throw new WalletError(
      'Freighter returned a signature in an unexpected format. Expected a 64-byte SEP-53 signature.',
      'INVALID_SIGNATURE',
    );
  }
  return bytesToBase64(bytes);
}

export async function signAuthChallenge(message: string, address: string): Promise<string> {
  const freighter = await loadFreighter();
  const result = await freighter.signMessage(message, {
    networkPassphrase: STELLAR_NETWORK.networkPassphrase,
    address,
  });
  const signatureError = readFreighterError(result);
  if (signatureError) {
    throw new WalletError(signatureError, 'SIGN_REJECTED');
  }
  if (result.signerAddress && result.signerAddress !== address) {
    throw new WalletError(
      'The signing account in Freighter does not match the connected wallet address.',
      'SIGNER_MISMATCH',
    );
  }
  return normalizeSignature(result.signedMessage);
}

export async function signTransactionWithWallet(
  transactionXdr: string,
  address: string,
): Promise<string> {
  const freighter = await loadFreighter();
  const result = await freighter.signTransaction(transactionXdr, {
    networkPassphrase: STELLAR_NETWORK.networkPassphrase,
    address,
  });
  const signatureError = readFreighterError(result);
  if (signatureError) {
    throw new WalletError(signatureError, 'SIGN_REJECTED');
  }
  if (result.signerAddress && result.signerAddress !== address) {
    throw new WalletError(
      'The signing account in Freighter does not match the connected wallet address.',
      'SIGNER_MISMATCH',
    );
  }
  if (!result.signedTxXdr) {
    throw new WalletError('Freighter did not return a signed transaction.', 'NO_SIGNED_TX');
  }
  return result.signedTxXdr;
}
