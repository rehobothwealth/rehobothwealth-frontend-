import type {
  AnalyticsOverview,
  Asset,
  Portfolio,
  TransactionRecord,
  VaultRecord,
} from '@/types/api';
import { formatAmount } from '@/lib/formatting/amount';
import { formatDateTime } from '@/lib/formatting/date';

export interface AssistantSource {
  label: string;
  detail: string;
}

export interface AssistantRecommendation {
  id: string;
  title: string;
  action: string;
  reasoning: string;
  benefits: string;
  risks: string;
  assets: string;
  estimatedImpact: string;
  dataTimestamp: string;
  requiredAuthorization: string;
  href: string;
  linkLabel: string;
}

export interface AssistantAnswer {
  title: string;
  summary: string;
  bullets: string[];
  recommendations: AssistantRecommendation[];
  sources: AssistantSource[];
  dataTimestamp: string;
  unavailable: string[];
}

export interface AssistantContext {
  overview: AnalyticsOverview | null;
  portfolios: Portfolio[] | null;
  vaultRecords: VaultRecord[] | null;
  transactions: TransactionRecord[] | null;
  assets: Asset[] | null;
  warnings: string[];
}

export const SUGGESTED_PROMPTS: Array<{ label: string; question: string }> = [
  {
    label: 'Explain my portfolio data',
    question: 'Explain my portfolio using the data available in the backend.',
  },
  {
    label: 'Explain my performance and yield',
    question: 'What performance, APY, or yield data is available for my account?',
  },
  {
    label: 'Summarize risk checks',
    question: 'How does risk validation work for my transactions and requests?',
  },
  {
    label: 'Summarize my activity',
    question: 'Summarize my deposits, withdrawals, and transaction activity.',
  },
  {
    label: 'Compare strategies',
    question: 'Can you compare strategies and summarize opportunities?',
  },
  {
    label: 'What are my next steps?',
    question: 'What are my next steps based on my current records?',
  },
];

export const ASSISTANT_DISCLAIMER =
  'Informational only. This assistant runs locally in your browser using deterministic rules over data fetched from the backend. It is not generative AI, does not provide investment advice or guarantees, and cannot sign, submit, approve, or modify any transaction.';

function countByStatus(byStatus: Record<string, number>, status: string): number {
  return byStatus[status] ?? 0;
}

function confirmedUnitsBullets(context: AssistantContext): string[] {
  const overview = context.overview;
  if (!overview) {
    return [
      'The analytics overview is unavailable right now, so confirmed net units cannot be summarized.',
    ];
  }
  if (overview.confirmedNetUnits.length === 0) {
    return [
      'No confirmed net unit balances exist yet. Confirmed deposits and withdrawals appear after the backend reconciles a submitted hash on-chain.',
    ];
  }
  return overview.confirmedNetUnits.map((row) => {
    const decimals = row.decimals ?? 7;
    const confirmedDeposits = formatAmount(row.confirmedDeposits, { maxFractionDigits: decimals });
    const confirmedWithdrawals = formatAmount(row.confirmedWithdrawals, {
      maxFractionDigits: decimals,
    });
    const netUnits = formatAmount(row.netUnits, { maxFractionDigits: decimals });
    return `${row.symbol} (${row.name}): confirmed deposits ${confirmedDeposits}, confirmed withdrawals ${confirmedWithdrawals}, net ${netUnits} units (raw token units, not a fiat value).`;
  });
}

function recommendationBase(
  dataTimestamp: string,
): Pick<AssistantRecommendation, 'estimatedImpact' | 'dataTimestamp' | 'requiredAuthorization'> {
  return {
    estimatedImpact:
      'No monetary impact can be estimated by this assistant: there are no price feeds, yield models, or fee analytics in the backend, and any amount depends on what you choose to enter.',
    dataTimestamp,
    requiredAuthorization:
      'Requires you to create or edit an intent/request yourself, pass backend risk validation where applicable, explicitly approve it, and sign with your connected wallet. The assistant cannot perform any of these steps.',
  };
}

function buildRecommendations(
  context: AssistantContext,
  dataTimestamp: string,
): AssistantRecommendation[] {
  const recommendations: AssistantRecommendation[] = [];
  const transactions = context.transactions;
  const overview = context.overview;
  const base = recommendationBase(dataTimestamp);

  const pendingTx = transactions?.filter((tx) => tx.status === 'PENDING') ?? [];
  const deniedPendingTx = pendingTx.filter((tx) => tx.riskDecision?.decision === 'DENY');
  if (pendingTx.length > 0) {
    recommendations.push({
      id: 'review-pending-intents',
      title: 'Review pending transaction intents',
      action: `Open the Transactions page and review the ${pendingTx.length} PENDING intent${pendingTx.length === 1 ? '' : 's'}${deniedPendingTx.length > 0 ? `, including ${deniedPendingTx.length} currently denied by the risk engine` : ''}.`,
      reasoning:
        'Pending intents are not authorized and cannot be signed or submitted yet. Backend risk validation evaluates each intent when you request authorization.',
      benefits:
        'Avoids leaving requests in an incomplete state and lets you read any risk-denial reasons before deciding what to change.',
      risks:
        'Denied intents return a risk decision with reasons; repeating the same request may be denied again. The assistant does not advise on how to change a request.',
      assets:
        pendingTx.length > 0
          ? Array.from(new Set(pendingTx.map((tx) => tx.assetSymbol))).join(', ')
          : 'None',
      ...base,
      href: '/transactions',
      linkLabel: 'Open transactions',
    });
  }

  const authorizedTx = transactions?.filter((tx) => tx.status === 'AUTHORIZED') ?? [];
  if (authorizedTx.length > 0) {
    recommendations.push({
      id: 'complete-authorized-intents',
      title: 'Complete or cancel authorized intents',
      action: `Review ${authorizedTx.length} AUTHORIZED intent${authorizedTx.length === 1 ? '' : 's'} and decide whether to build, sign, and submit with your wallet, or cancel the intent.`,
      reasoning:
        'Authorized intents have passed backend risk validation but have no confirmed on-chain result until you sign and the backend reconciles a matching Stellar transaction hash.',
      benefits:
        'Keeps the intent pipeline accurate and ensures nothing is submitted without your explicit wallet signature.',
      risks:
        'Submitting an on-chain transaction is irreversible once confirmed, and network fees may apply. Success is only shown after reconciliation confirms the transaction on-chain.',
      assets:
        authorizedTx.length > 0
          ? Array.from(new Set(authorizedTx.map((tx) => tx.assetSymbol))).join(', ')
          : 'None',
      ...base,
      href: '/transactions',
      linkLabel: 'Open transactions',
    });
  }

  const depositPending = overview?.lifecycle.deposits.byStatus.PENDING ?? 0;
  const depositSubmitted = overview?.lifecycle.deposits.byStatus.SUBMITTED ?? 0;
  const withdrawalWork =
    (overview?.lifecycle.withdrawals.byStatus.PENDING ?? 0) +
    (overview?.lifecycle.withdrawals.byStatus.AUTHORIZED ?? 0) +
    (overview?.lifecycle.withdrawals.byStatus.SUBMITTED ?? 0);

  if (depositPending + depositSubmitted + withdrawalWork > 0) {
    recommendations.push({
      id: 'review-classic-requests',
      title: 'Review deposit and withdrawal requests',
      action:
        'Open the Deposit & withdrawal requests tab to check requests awaiting a transaction hash, authorization, or reconciliation.',
      reasoning: `You have ${depositPending} pending deposit${depositPending === 1 ? '' : 's'}, ${depositSubmitted} submitted deposit${depositSubmitted === 1 ? '' : 's'}, and ${withdrawalWork} withdrawal request${withdrawalWork === 1 ? '' : 's'} not yet confirmed.`,
      benefits:
        'Submitted requests stay SUBMITTED until the backend finds the matching payment on Stellar Horizon and verifies it.',
      risks:
        'A request is never considered successful before backend reconciliation reports CONFIRMED. Submitting an incorrect transaction hash fails validation.',
      assets: 'See each request record for its asset',
      ...base,
      href: '/transactions',
      linkLabel: 'Open requests',
    });
  }

  const pausedVaults = context.vaultRecords?.filter((vault) => vault.status === 'PAUSED') ?? [];
  if (pausedVaults.length > 0) {
    recommendations.push({
      id: 'review-paused-vaults',
      title: 'Review paused vault records',
      action: `Check ${pausedVaults.length} vault record${pausedVaults.length === 1 ? '' : 's'} marked PAUSED (${pausedVaults.map((vault) => vault.name).join(', ')}) before treating them as active bookkeeping entries.`,
      reasoning:
        'Vault records are backend bookkeeping entries; a PAUSED record is not an active vault. Live on-chain vault status is read from the Soroban contracts on each vault page.',
      benefits: 'Keeps portfolio grouping and reporting aligned with vault intent.',
      risks:
        'Backend vault records do not control smart contracts and do not guarantee any on-chain vault state or availability.',
      assets: 'See vault page for on-chain asset details',
      ...base,
      href: '/vaults',
      linkLabel: 'Open vaults',
    });
  }

  if (recommendations.length === 0) {
    recommendations.push({
      id: 'no-pending-actions',
      title: 'No pending workflow items detected',
      action:
        'No pending, authorized, or submitted records were found in the loaded backend data. Continue only with actions you explicitly initiate.',
      reasoning:
        'The assistant only reflects records returned by the backend for your authenticated session.',
      benefits: 'Confirms there are no incomplete pipeline requests visible in the backend.',
      risks:
        'This summary excludes direct Soroban vault interactions, which are not backend ledger records, and does not evaluate investment suitability.',
      assets:
        context.overview && context.overview.confirmedNetUnits.length > 0
          ? context.overview.confirmedNetUnits.map((row) => row.symbol).join(', ')
          : 'None confirmed',
      ...base,
      href: '/dashboard',
      linkLabel: 'Open dashboard',
    });
  }

  return recommendations;
}

function sourcesFor(context: AssistantContext): AssistantSource[] {
  const sources: AssistantSource[] = [];
  if (context.overview) {
    sources.push({
      label: 'Analytics overview',
      detail: `GET /analytics/overview · generated ${formatDateTime(context.overview.generatedAt)}`,
    });
  }
  if (context.transactions) {
    sources.push({
      label: 'Transaction intents',
      detail: `GET /transactions · ${context.transactions.length} record${context.transactions.length === 1 ? '' : 's'}`,
    });
  }
  if (context.vaultRecords) {
    sources.push({
      label: 'Vault bookkeeping records',
      detail: `GET /vault-records · ${context.vaultRecords.length} record${context.vaultRecords.length === 1 ? '' : 's'}`,
    });
  }
  if (context.portfolios) {
    sources.push({
      label: 'Portfolios',
      detail: `GET /portfolios · ${context.portfolios.length} record${context.portfolios.length === 1 ? '' : 's'}`,
    });
  }
  if (context.assets) {
    sources.push({
      label: 'Asset registry',
      detail: `GET /assets · ${context.assets.length} asset${context.assets.length === 1 ? '' : 's'}`,
    });
  }
  for (const warning of context.warnings) {
    sources.push({ label: 'Data warning', detail: warning });
  }
  return sources;
}

function dataTimestamp(context: AssistantContext): string {
  return context.overview?.generatedAt ?? new Date().toISOString();
}

function hasAny(text: string, keywords: string[]): boolean {
  return keywords.some((keyword) => text.includes(keyword));
}

export function answerQuestion(question: string, context: AssistantContext): AssistantAnswer {
  const q = question.trim().toLowerCase();
  const timestamp = dataTimestamp(context);
  const sources = sourcesFor(context);
  const overview = context.overview;
  const unavailable: string[] = [];

  const wantsRecommendation = hasAny(q, [
    'recommend',
    'suggest',
    'next step',
    'next steps',
    'should i',
    'what should',
    'opportunit',
    'action',
  ]);

  const recommendations = wantsRecommendation ? buildRecommendations(context, timestamp) : [];

  if (hasAny(q, ['performance', 'yield', 'apy', 'return', 'profit', 'earn', 'gain', 'history'])) {
    unavailable.push(
      'No APY, historical return, TWAP/TWR, profit, yield, or historical performance series exists in the backend.',
      'No price or exchange-rate feed is configured, so unit balances cannot be converted into fiat performance.',
    );
    if (overview) {
      unavailable.push(...overview.limitations);
    }
    return {
      title: 'Performance and yield data',
      summary:
        'There is no performance or yield data the frontend can honestly report. The backend stores lifecycle records and confirmed token-unit totals only; it has no price, return, APY, or history fields.',
      bullets: [
        'Confirmed net units per asset are unit counts, not valuations or returns.',
        'Vault share price and reward pool state are read live from Soroban contracts on each vault page, but the frontend does not compute APY or historical returns from them.',
        'Any realized-vs-estimated yield figure would require indexed price and event history that this backend does not provide.',
      ],
      recommendations: buildRecommendations(context, timestamp),
      sources,
      dataTimestamp: timestamp,
      unavailable: Array.from(new Set(unavailable)),
    };
  }

  if (hasAny(q, ['risk', 'limit', 'denied', 'deny', 'validation'])) {
    const deniedTx =
      context.transactions?.filter((tx) => tx.riskDecision?.decision === 'DENY') ?? [];
    const allowedTx =
      context.transactions?.filter((tx) => tx.riskDecision?.decision === 'ALLOW') ?? [];
    const bullets = [
      'Risk validation is performed by the backend risk engine, not by this frontend or assistant.',
      'Transaction intents and classic deposit/withdrawal requests are evaluated at creation or authorization; a DENY leaves the record in place with its reasons and does not progress it.',
      'On-chain Soroban vault actions are bounded by contract pause flags and risk-limit parameters read from the vault contracts; those limits are displayed on each vault page.',
    ];
    if (context.transactions) {
      bullets.push(
        `Loaded transaction intents: ${allowedTx.length} with an ALLOW decision and ${deniedTx.length} with a DENY decision.`,
      );
    }
    unavailable.push(
      'No risk score, risk profile, or risk rating exists for strategies or portfolios in the backend.',
      'The frontend does not replace backend or smart-contract risk validation.',
    );
    return {
      title: 'How risk validation works',
      summary:
        'Your records can be checked against backend risk limits before authorization, but the assistant cannot approve, override, or bypass those checks.',
      bullets,
      recommendations: buildRecommendations(context, timestamp),
      sources,
      dataTimestamp: timestamp,
      unavailable: Array.from(new Set(unavailable)),
    };
  }

  if (hasAny(q, ['strategy', 'strategies', 'compare', 'comparison', 'opportunit'])) {
    return {
      title: 'Strategy catalog and comparisons',
      summary:
        'Strategies cannot be compared on performance or risk because neither metric exists in either source. The backend catalog provides metadata only, and the on-chain StrategyRegistry provides allocation caps and adapter addresses enforced by vault contracts.',
      bullets: [
        'Backend strategy records contain only name, slug, description, category, and status; they carry no APY, risk score, allocation, performance, or recommendations.',
        'On-chain StrategyRegistry records expose registration ID, name, active flag, maximum allocation in basis points, adapter address, asset contract, and creation time.',
        'A strategy maximum allocation is a cap enforced by vault contracts, not a current allocation or a return estimate.',
        'Registry records do not link directly to backend catalog IDs; matching names between the two is informational only.',
      ],
      recommendations: buildRecommendations(context, timestamp),
      sources,
      dataTimestamp: timestamp,
      unavailable: [
        'No performance, risk, or opportunity ranking can be computed from the available records.',
        'The frontend generates no automated strategy recommendations.',
      ],
    };
  }

  if (hasAny(q, ['vault'])) {
    const records = context.vaultRecords;
    const byStatus: Record<string, number> = {};
    for (const vault of records ?? []) {
      byStatus[vault.status] = (byStatus[vault.status] ?? 0) + 1;
    }
    const bullets: string[] = [];
    if (!records) {
      bullets.push('Vault bookkeeping records could not be loaded right now.');
    } else if (records.length === 0) {
      bullets.push('No backend vault bookkeeping records exist for your account.');
    } else {
      bullets.push(
        `Backend vault bookkeeping records by status: ${Object.entries(byStatus)
          .map(([status, count]) => `${status} ${count}`)
          .join(', ')}.`,
      );
      bullets.push(
        'Vault records are backend metadata (name, description, optional portfolio and strategy links, status); they do not control contracts or hold balances.',
      );
    }
    bullets.push(
      'Live on-chain vault details — asset, share price, idle liquidity, deployed strategy positions, fee config, risk limits, pause flags, and reward pool — are read directly from Soroban contracts on each vault page.',
      'Direct Soroban deposits, withdrawals, and reward claims require wallet signature and are not recorded in the backend ledger.',
    );
    return {
      title: 'Vaults overview',
      summary:
        'Backend vault records and on-chain Soroban vaults are separate sources and are presented separately in the app.',
      bullets,
      recommendations: buildRecommendations(context, timestamp),
      sources,
      dataTimestamp: timestamp,
      unavailable: [
        'No APY, TVL in fiat, or historical vault performance is available.',
        'Only vaults deployed in the configured Stellar deployment are accessible from the vaults page.',
      ],
    };
  }

  if (
    hasAny(q, [
      'transaction',
      'activity',
      'deposit',
      'withdraw',
      'pending',
      'authorize',
      'submit',
      'hash',
    ])
  ) {
    const bullets: string[] = [];
    const tx = overview?.lifecycle.transactions;
    if (tx) {
      bullets.push(`Transaction intents: ${tx.total} total.`);
      for (const [status, count] of Object.entries(tx.byStatus)) {
        bullets.push(`${status}: ${count}`);
      }
    } else {
      bullets.push('Analytics lifecycle counts are unavailable right now.');
    }
    if (overview) {
      bullets.push(
        `Deposit requests: ${overview.lifecycle.deposits.total} total, with ${countByStatus(overview.lifecycle.deposits.byStatus, 'CONFIRMED')} confirmed.`,
      );
      bullets.push(
        `Withdrawal requests: ${overview.lifecycle.withdrawals.total} total, with ${countByStatus(overview.lifecycle.withdrawals.byStatus, 'CONFIRMED')} confirmed.`,
      );
    }
    bullets.push(
      'Transaction intents move through authorize → sign and submit a Stellar hash → backend reconciliation. Deposit requests go pending → submit hash → reconcile; withdrawal requests also require authorization before submission.',
      'A record is never treated as successful by the app until backend reconciliation reports CONFIRMED.',
    );
    return {
      title: 'Activity summary',
      summary:
        'Counts below come from your backend analytics overview and reflect stored record states, not market activity.',
      bullets,
      recommendations: buildRecommendations(context, timestamp),
      sources,
      dataTimestamp: timestamp,
      unavailable: [
        'Fee totals and reward-income totals are not stored for these backend records.',
        'Pending or submitted records may change after backend reconciliation runs.',
      ],
    };
  }

  if (hasAny(q, ['fee', 'reward', 'claim', 'income'])) {
    return {
      title: 'Fees and rewards',
      summary:
        'The backend records no fee amounts or reward income. On-chain reward pools exist only where a vault contract was deployed with one, and are read live on each vault page.',
      bullets: [
        'Transaction and request records do not store network fees, so fee analytics and fee history are unavailable.',
        'Vault reward pool totals and your simulated claimable amount are read from the contract on the vault page; claiming requires an explicit Freighter signature.',
        'Base network fee estimates shown during payment building are protocol minimums, not historical fee data.',
      ],
      recommendations: buildRecommendations(context, timestamp),
      sources,
      dataTimestamp: timestamp,
      unavailable: [
        'No fee, gas, or reward-income analytics exist in the backend.',
        'No reward APY or reward history is available.',
      ],
    };
  }

  if (
    hasAny(q, [
      'portfolio',
      'holding',
      'balance',
      'allocation',
      'asset',
      'value',
      'worth',
      'position',
    ])
  ) {
    const portfolioCount = context.portfolios?.length;
    const bullets: string[] = [];
    if (portfolioCount === undefined) {
      bullets.push('Portfolios could not be loaded right now.');
    } else if (portfolioCount === 0) {
      bullets.push('No backend portfolios exist yet. You can create one from the Portfolio page.');
    } else {
      bullets.push(
        `You have ${portfolioCount} backend portfolio record${portfolioCount === 1 ? '' : 's'}: ${context.portfolios?.map((portfolio) => `${portfolio.name} (base currency ${portfolio.baseCurrency})`).join(', ')}.`,
      );
    }
    bullets.push(...confirmedUnitsBullets(context));
    const activeAssets = context.assets?.filter((asset) => asset.isActive).length;
    if (activeAssets !== undefined) {
      bullets.push(
        `The backend asset registry lists ${activeAssets} active asset${activeAssets === 1 ? '' : 's'}.`,
      );
    }
    bullets.push(
      'No fiat valuation is shown because no market prices or exchange rates are available; balances are confirmed token units only.',
    );
    return {
      title: 'Portfolio data explanation',
      summary:
        'Your portfolio view is a set of bookkeeping portfolios, vault records, and confirmed net token units. It is not a marked-to-market valuation.',
      bullets,
      recommendations: buildRecommendations(context, timestamp),
      sources,
      dataTimestamp: timestamp,
      unavailable: [
        'No total portfolio value in currency, price per asset, or 24h/30d change is available.',
        'Direct Soroban vault positions are excluded from backend confirmed net units and are shown on each vault page.',
      ],
    };
  }

  const fallbackBullets = [
    'Explain portfolio data from backend portfolios, confirmed net units, and the asset registry.',
    'Summarize transaction intents and classic deposit/withdrawal request states.',
    'Explain how backend risk validation and on-chain vault limits work.',
    'Describe what strategy catalog and on-chain StrategyRegistry records contain.',
    'List next workflow steps from your pending records (with required authorization fields).',
  ];
  if (context.warnings.length > 0) {
    fallbackBullets.push(`Some data could not be loaded: ${context.warnings.join(' ')}`);
  }
  return {
    title: 'What this assistant can explain',
    summary:
      'This assistant is a local, deterministic explainer over your live backend data. It cannot access external AI services, sign transactions, or give investment advice.',
    bullets: fallbackBullets,
    recommendations,
    sources,
    dataTimestamp: timestamp,
    unavailable: [
      'Generative AI endpoints are not implemented in the backend; no question or data leaves your browser.',
      'No performance, APY, risk score, price, or recommendation engine output is available.',
    ],
  };
}
