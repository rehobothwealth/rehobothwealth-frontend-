export type StellarNetworkName = 'testnet' | 'mainnet' | 'futurenet';

export interface StellarContractIds {
  accessManager: string | null;
  assetRegistry: string | null;
  feeManager: string | null;
  emergencyManager: string | null;
  riskManager: string | null;
  strategyRegistry: string | null;
  strategyExecutor: string | null;
  yieldDistributor: string | null;
  treasuryManager: string | null;
  vaultFactory: string | null;
}

export interface StellarNetworkConfig {
  name: StellarNetworkName;
  label: string;
  isTestNetwork: boolean;
  horizonUrl: string;
  rpcUrl: string;
  networkPassphrase: string;
  explorerTxBaseUrl: string;
  simulationSource: string | null;
  contracts: StellarContractIds;
  deploymentSource: string | null;
  deployedAt: string | null;
  verifiedDeployment: boolean;
}

interface KnownNetwork {
  label: string;
  isTestNetwork: boolean;
  horizonUrl: string;
  rpcUrl: string;
  networkPassphrase: string;
  explorerTxBaseUrl: string;
}

const KNOWN_NETWORKS: Record<StellarNetworkName, KnownNetwork> = {
  testnet: {
    label: 'Stellar Testnet',
    isTestNetwork: true,
    horizonUrl: 'https://horizon-testnet.stellar.org',
    rpcUrl: 'https://soroban-testnet.stellar.org',
    networkPassphrase: 'Test SDF Network ; September 2015',
    explorerTxBaseUrl: 'https://stellar.expert/explorer/testnet/tx/',
  },
  mainnet: {
    label: 'Stellar Mainnet',
    isTestNetwork: false,
    horizonUrl: 'https://horizon.stellar.org',
    rpcUrl: 'https://soroban.stellar.org',
    networkPassphrase: 'Public Global Stellar Network ; September 2015',
    explorerTxBaseUrl: 'https://stellar.expert/explorer/public/tx/',
  },
  futurenet: {
    label: 'Stellar Futurenet',
    isTestNetwork: true,
    horizonUrl: 'https://horizon-futurenet.stellar.org',
    rpcUrl: 'https://rpc-futurenet.stellar.org',
    networkPassphrase: 'Test SDF Future Network ; October 2022',
    explorerTxBaseUrl: 'https://stellar.expert/explorer/futurenet/tx/',
  },
};

// Verified testnet deployment record from rehobothwealth-smartcontract
// (deployments/testnet/contracts.json, deployed 2026-12-15T23:49:36Z).
// Mainnet has not been deployed or audited; do not supply mainnet defaults here.
const VERIFIED_TESTNET_DEPLOYMENT = {
  accessManager: 'CCDOBCVT3UDSNH67KKZX6YM75IXAHSK47LR5YHWIGXQOUTE65RI4LLS3',
  assetRegistry: 'CBIT74IMJFDTXKB4FM7U6D67CNUWWPWV573DMH6DXGQHBJWQFPJMJRHX',
  feeManager: 'CBIXFVMXNZZAJ5PFQXXIB5PGGMMO2XZCTHF665MVJLJTEV5STLXMZV3Q',
  emergencyManager: 'CBBX3IBKQ2DFXTCOKFDEA54PGP57BHDGQJWBKCB34WQYKME6U6DLUNPA',
  riskManager: 'CA7CVZTTQSILUI3YD3UJTCHKAUKN2CD3CMGSATOUQEWSZ6NWHLMZHOI3',
  strategyRegistry: 'CDFUCRDQJSK6SYQFBCA7USMUSVQELOA3WRPM6OXYZLL3MGT332QS2Y26',
  strategyExecutor: 'CDRTZ2LOJDJUWSX2HUWTGUIO4EZW3TJELOPAC6Y6QVNBJZYE2HKDUI4X',
  yieldDistributor: 'CA2QS77IM5D72C4KJUGJAOKS7XQYNOPASWKYZPCRCA7675BIBBMX6TUK',
  treasuryManager: 'CDRZLWS6WNDTLM6S6LB2HLA4WUDFGU4SDCWDBCNVU3AWX74R3T2NODIU',
  vaultFactory: 'CD3R6DXUF3KS6XHZYW4UKQRHONGR32KUJMSLDCAHJQUIA24OD4PZLYIJ',
} as const;

const VERIFIED_TESTNET_SIMULATION_SOURCE =
  'GDVWAKIBN6V6VT3GALDQ4KEQMG5PX745WGEFN3H4WCKRQB5HMGJX5QLL';

function parseNetwork(value: string | undefined): StellarNetworkName {
  if (value === 'mainnet' || value === 'futurenet' || value === 'testnet') {
    return value;
  }
  return 'testnet';
}

function envContract(value: string | undefined, fallback: string | null): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed : fallback;
}

function buildNetworkConfig(): StellarNetworkConfig {
  const name = parseNetwork(process.env.NEXT_PUBLIC_STELLAR_NETWORK);
  const known = KNOWN_NETWORKS[name];
  const isVerifiedTestnet = name === 'testnet';

  const contracts: StellarContractIds = {
    accessManager: envContract(
      process.env.NEXT_PUBLIC_STELLAR_ACCESS_MANAGER_ID,
      isVerifiedTestnet ? VERIFIED_TESTNET_DEPLOYMENT.accessManager : null,
    ),
    assetRegistry: envContract(
      process.env.NEXT_PUBLIC_STELLAR_ASSET_REGISTRY_ID,
      isVerifiedTestnet ? VERIFIED_TESTNET_DEPLOYMENT.assetRegistry : null,
    ),
    feeManager: envContract(
      process.env.NEXT_PUBLIC_STELLAR_FEE_MANAGER_ID,
      isVerifiedTestnet ? VERIFIED_TESTNET_DEPLOYMENT.feeManager : null,
    ),
    emergencyManager: envContract(
      process.env.NEXT_PUBLIC_STELLAR_EMERGENCY_MANAGER_ID,
      isVerifiedTestnet ? VERIFIED_TESTNET_DEPLOYMENT.emergencyManager : null,
    ),
    riskManager: envContract(
      process.env.NEXT_PUBLIC_STELLAR_RISK_MANAGER_ID,
      isVerifiedTestnet ? VERIFIED_TESTNET_DEPLOYMENT.riskManager : null,
    ),
    strategyRegistry: envContract(
      process.env.NEXT_PUBLIC_STELLAR_STRATEGY_REGISTRY_ID,
      isVerifiedTestnet ? VERIFIED_TESTNET_DEPLOYMENT.strategyRegistry : null,
    ),
    strategyExecutor: envContract(
      process.env.NEXT_PUBLIC_STELLAR_STRATEGY_EXECUTOR_ID,
      isVerifiedTestnet ? VERIFIED_TESTNET_DEPLOYMENT.strategyExecutor : null,
    ),
    yieldDistributor: envContract(
      process.env.NEXT_PUBLIC_STELLAR_YIELD_DISTRIBUTOR_ID,
      isVerifiedTestnet ? VERIFIED_TESTNET_DEPLOYMENT.yieldDistributor : null,
    ),
    treasuryManager: envContract(
      process.env.NEXT_PUBLIC_STELLAR_TREASURY_MANAGER_ID,
      isVerifiedTestnet ? VERIFIED_TESTNET_DEPLOYMENT.treasuryManager : null,
    ),
    vaultFactory: envContract(
      process.env.NEXT_PUBLIC_STELLAR_VAULT_FACTORY_ID,
      isVerifiedTestnet ? VERIFIED_TESTNET_DEPLOYMENT.vaultFactory : null,
    ),
  };

  const customContracts = Object.values(contracts).some(Boolean);

  return {
    name,
    label: known.label,
    isTestNetwork: known.isTestNetwork,
    horizonUrl: process.env.NEXT_PUBLIC_STELLAR_HORIZON_URL?.trim() || known.horizonUrl,
    rpcUrl: process.env.NEXT_PUBLIC_STELLAR_RPC_URL?.trim() || known.rpcUrl,
    networkPassphrase:
      process.env.NEXT_PUBLIC_STELLAR_NETWORK_PASSPHRASE?.trim() || known.networkPassphrase,
    explorerTxBaseUrl:
      process.env.NEXT_PUBLIC_STELLAR_EXPLORER_TX_URL?.trim() || known.explorerTxBaseUrl,
    simulationSource: envContract(
      process.env.NEXT_PUBLIC_STELLAR_SIMULATION_SOURCE,
      isVerifiedTestnet ? VERIFIED_TESTNET_SIMULATION_SOURCE : null,
    ),
    contracts,
    deploymentSource: isVerifiedTestnet
      ? 'rehobothwealth-smartcontract/deployments/testnet/contracts.json'
      : null,
    deployedAt: isVerifiedTestnet ? '2026-12-15T23:49:36Z' : null,
    verifiedDeployment: isVerifiedTestnet && customContracts,
  };
}

export const STELLAR_NETWORK = buildNetworkConfig();

export const CONTRACTS_CONFIGURED = Boolean(
  STELLAR_NETWORK.contracts.vaultFactory && STELLAR_NETWORK.contracts.assetRegistry,
);

export function isSupportedNetworkPassphrase(passphrase: string): boolean {
  return passphrase === STELLAR_NETWORK.networkPassphrase;
}

export function explorerTxUrl(hash: string): string {
  return `${STELLAR_NETWORK.explorerTxBaseUrl}${encodeURIComponent(hash)}`;
}

export function explorerAccountUrl(address: string): string {
  const base = STELLAR_NETWORK.explorerTxBaseUrl.replace(/\/tx\/?$/, '');
  return `${base}/account/${encodeURIComponent(address)}`;
}

export function explorerContractUrl(contractId: string): string {
  const base = STELLAR_NETWORK.explorerTxBaseUrl.replace(/\/tx\/?$/, '');
  return `${base}/contract/${encodeURIComponent(contractId)}`;
}
