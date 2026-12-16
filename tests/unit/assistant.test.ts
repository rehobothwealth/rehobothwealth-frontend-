import { describe, expect, it } from 'vitest';
import {
  ASSISTANT_DISCLAIMER,
  answerQuestion,
  type AssistantContext,
} from '@/features/ai/assistant';
import type {
  AnalyticsOverview,
  Asset,
  Portfolio,
  TransactionRecord,
  VaultRecord,
} from '@/types/api';

const overview: AnalyticsOverview = {
  generatedAt: '2026-12-16T10:00:00Z',
  scope: 'USER',
  lifecycle: {
    deposits: { total: 2, byStatus: { CONFIRMED: 1, PENDING: 1 } },
    withdrawals: { total: 1, byStatus: { AUTHORIZED: 1 } },
    transactions: { total: 2, byStatus: { PENDING: 1, CONFIRMED: 1 }, byType: { TRANSFER: 2 } },
  },
  confirmedNetUnits: [
    {
      assetId: 'asset-xlm',
      symbol: 'XLM',
      name: 'Stellar Lumens',
      assetType: 'NATIVE',
      network: 'testnet',
      decimals: 7,
      confirmedDeposits: '100',
      confirmedWithdrawals: '25',
      netUnits: '75',
    },
  ],
  limitations: ['No market prices or fiat valuation is available.'],
};

const portfolios: Portfolio[] = [
  {
    id: 'portfolio-1',
    userId: 'user-1',
    name: 'Core Book',
    description: null,
    baseCurrency: 'USD',
    createdAt: '2026-12-01T00:00:00Z',
    updatedAt: '2026-12-01T00:00:00Z',
  },
];

const vaultRecords: VaultRecord[] = [
  {
    id: 'vault-1',
    userId: 'user-1',
    portfolioId: 'portfolio-1',
    strategyId: null,
    name: 'Paused Vault Record',
    description: null,
    status: 'PAUSED',
    createdAt: '2026-12-01T00:00:00Z',
    updatedAt: '2026-12-01T00:00:00Z',
  },
];

const transactions: TransactionRecord[] = [
  {
    id: 'tx-1',
    userId: 'user-1',
    walletId: null,
    type: 'TRANSFER',
    status: 'PENDING',
    amount: '5',
    assetSymbol: 'XLM',
    stellarTxHash: null,
    sourceAccount: null,
    destinationAccount: null,
    memo: null,
    metadata: null,
    riskDecision: null,
    authorizedAt: null,
    submittedAt: null,
    reconciledAt: null,
    failureReason: null,
    createdAt: '2026-12-16T09:00:00Z',
    updatedAt: '2026-12-16T09:00:00Z',
  },
];

const assets: Asset[] = [
  {
    id: 'asset-xlm',
    symbol: 'XLM',
    name: 'Stellar Lumens',
    assetType: 'NATIVE',
    issuer: null,
    contractAddress: null,
    network: 'testnet',
    decimals: 7,
    isActive: true,
    createdAt: '2026-12-01T00:00:00Z',
    updatedAt: '2026-12-01T00:00:00Z',
  },
];

const context: AssistantContext = {
  overview,
  portfolios,
  vaultRecords,
  transactions,
  assets,
  warnings: [],
};

describe('local deterministic AI assistant', () => {
  it('explains portfolio data using only confirmed units and states valuation is unavailable', () => {
    const answer = answerQuestion('Explain my portfolio', context);
    expect(answer.title).toBe('Portfolio data explanation');
    expect(answer.bullets.join(' ')).toContain('XLM');
    expect(answer.bullets.join(' ')).toContain('net 75 units');
    expect(answer.bullets.join(' ')).toContain('Core Book');
    expect(answer.unavailable.join(' ')).toMatch(/No total portfolio value/);
    expect(answer.sources.map((source) => source.label)).toContain('Analytics overview');
    expect(answer.dataTimestamp).toBe('2026-12-16T10:00:00Z');
  });

  it('refuses to fabricate performance, APY, or yield metrics', () => {
    const answer = answerQuestion('What is my APY and performance history?', context);
    expect(answer.title).toBe('Performance and yield data');
    expect(answer.summary).toMatch(/no performance or yield data/i);
    expect(answer.unavailable.join(' ')).toMatch(/No APY, historical return/);
    expect(answer.unavailable).toContain('No market prices or fiat valuation is available.');
    expect(answer.bullets.join(' ')).not.toMatch(/\d+(\.\d+)?%/);
  });

  it('explains strategy metadata limits instead of comparing performance or risk', () => {
    const answer = answerQuestion('Compare strategies and opportunities', context);
    expect(answer.title).toBe('Strategy catalog and comparisons');
    expect(answer.bullets.join(' ')).toContain('name, slug, description, category, and status');
    expect(answer.unavailable.join(' ')).toMatch(/No performance, risk, or opportunity ranking/);
    expect(answer.unavailable.join(' ')).toContain('no automated strategy recommendations');
  });

  it('summarizes lifecycle counts from the backend overview', () => {
    const answer = answerQuestion('Summarize my deposit and withdrawal activity', context);
    expect(answer.title).toBe('Activity summary');
    expect(answer.bullets.join(' ')).toContain('Transaction intents: 2 total.');
    expect(answer.bullets.join(' ')).toContain('Deposit requests: 2 total, with 1 confirmed.');
    expect(answer.bullets.join(' ')).toContain('Withdrawal requests: 1 total, with 0 confirmed.');
  });

  it('returns next-step suggestions with every required authorization and impact field', () => {
    const answer = answerQuestion('What are my next steps?', context);
    expect(answer.recommendations.length).toBeGreaterThan(0);
    for (const recommendation of answer.recommendations) {
      expect(recommendation.action.length).toBeGreaterThan(0);
      expect(recommendation.reasoning.length).toBeGreaterThan(0);
      expect(recommendation.benefits.length).toBeGreaterThan(0);
      expect(recommendation.risks.length).toBeGreaterThan(0);
      expect(recommendation.assets.length).toBeGreaterThan(0);
      expect(recommendation.estimatedImpact).toMatch(/No monetary impact can be estimated/);
      expect(recommendation.dataTimestamp).toBe('2026-12-16T10:00:00Z');
      expect(recommendation.requiredAuthorization).toMatch(/cannot perform any of these steps/);
    }
    const ids = answer.recommendations.map((recommendation) => recommendation.id);
    expect(ids).toContain('review-pending-intents');
    expect(ids).toContain('review-classic-requests');
    expect(ids).toContain('review-paused-vaults');
  });

  it('notes failed data sources in warnings and fallback answers', () => {
    const answer = answerQuestion('hello', {
      ...context,
      overview: null,
      warnings: ['Analytics overview failed to load.'],
    });
    expect(answer.title).toBe('What this assistant can explain');
    expect(answer.sources.map((source) => source.detail)).toContain(
      'Analytics overview failed to load.',
    );
    expect(answer.bullets.join(' ')).toMatch(/Some data could not be loaded/);
    expect(ASSISTANT_DISCLAIMER).toMatch(/cannot sign, submit, approve, or modify/);
  });
});
