import {
  Activity,
  ArrowRight,
  BellRing,
  Coins,
  Database,
  KeyRound,
  Landmark,
  Layers,
  LineChart,
  ShieldCheck,
  Sparkles,
  Wallet,
} from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { MarketingPageHero } from '@/components/marketing/page-hero';
import { IconTile, MarketingSection, SectionHeading } from '@/components/marketing/section';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { STELLAR_NETWORK } from '@/config/stellar';

export const metadata: Metadata = {
  title: 'Features',
  description:
    'Explore RehobothWealth capabilities across wallet identity, portfolios, Soroban vaults, transaction pipelines, analytics, and AI-assisted explanations.',
};

const CAPABILITY_GROUPS = [
  {
    icon: KeyRound,
    title: 'Wallet identity & access',
    status: 'Available',
    statusVariant: 'success' as const,
    points: [
      'Freighter connection with live account and network detection',
      'Active Stellar network shown throughout the app, including testnet warnings',
      'Backend-issued nonce challenge signed with SEP-53 message signing',
      'Server-side session stored in an httpOnly cookie; token never exposed to browser JavaScript',
      'Route protection that redirects unauthenticated visitors to wallet connection',
    ],
  },
  {
    icon: Wallet,
    title: 'Dashboard & overview',
    status: 'Available',
    statusVariant: 'success' as const,
    points: [
      'Lifecycle summary from the backend analytics overview',
      'Confirmed net unit balances per asset, separate from any valuation estimates',
      'Recent transactions, deposits, withdrawals, and unread notifications',
      'Explicit limitation notes and loading, empty, error, and refresh states',
      'No fabricated portfolio totals, APYs, or historical performance charts',
    ],
  },
  {
    icon: Landmark,
    title: 'Portfolios & asset registry',
    status: 'Available',
    statusVariant: 'success' as const,
    points: [
      'Create, edit, and remove owned portfolios with base currency metadata',
      'Portfolio analytics view with vault counts and confirmed net units',
      'Search and filter supported assets by symbol, network, type, and active status',
      'Asset detail pages showing issuer, contract address, network, and decimals',
      'Distinguish backend asset metadata from on-chain asset registry entries',
    ],
  },
  {
    icon: Layers,
    title: 'Soroban vaults & rewards',
    status: 'Available with configured contracts',
    statusVariant: 'success' as const,
    points: [
      'Discover vaults from the on-chain VaultFactory and read live vault info',
      'Inspect total assets, idle and deployed capital, shares, share price, and status',
      'Deposit and withdraw with simulation previews and slippage guards',
      'Withdrawals remain available when deposits are paused or a vault is paused',
      'Read reward pools and claimable yield; claim through your wallet',
      'Separate backend vault records clearly from on-chain vault contracts',
    ],
  },
  {
    icon: ShieldCheck,
    title: 'Transaction pipeline',
    status: 'Available',
    statusVariant: 'success' as const,
    points: [
      'Create classic Stellar payment intents for deposits, withdrawals, transfers, and more',
      'Explicit authorize step evaluates deterministic backend risk policy',
      'Build, sign, and submit classic payments with Freighter',
      'Attach transaction hash, reconcile against Horizon, and track confirmed or failed status',
      'Explorer links for every submitted transaction hash',
      'Backend classic deposit and withdrawal rails are supported by the typed client; dedicated screens are not exposed in this release',
    ],
  },
  {
    icon: LineChart,
    title: 'Analytics & reporting',
    status: 'Available (no market pricing)',
    statusVariant: 'info' as const,
    points: [
      'Status and type breakdowns for transactions, deposits, and withdrawals',
      'Confirmed net units by asset with exact decimal formatting',
      'Allocation visualizations based only on confirmed units',
      'CSV export of lifecycle records and confirmed net units',
      'Valuation, fees in fiat, rewards history, and time-series charts are marked unavailable rather than estimated',
    ],
  },
  {
    icon: Sparkles,
    title: 'AI assistant',
    status: 'Limited: deterministic mode',
    statusVariant: 'warning' as const,
    points: [
      'Explains live portfolio state, vault mechanics, and risk-checked workflows',
      'Provides informational prompt suggestions and guardrail reminders',
      'Conversation history kept locally in your browser for this session',
      'Generative AI endpoints are not implemented by the backend; the UI states this plainly',
      'Never signs or submits transactions, and never claims guaranteed outcomes',
    ],
  },
  {
    icon: BellRing,
    title: 'Notifications & settings',
    status: 'Available (in-app only)',
    statusVariant: 'info' as const,
    points: [
      'In-app notification inbox with read status and delivery metadata',
      'Wallet list with ownership verification status, session details, and theme preference',
      'Active network details, explorer links, and contract configuration visibility',
      'Email, SMS, and push notification preferences are not provided by the backend',
      'No sensitive wallet credentials are ever stored in settings',
    ],
  },
];

const ARCHITECTURE_ROWS = [
  {
    icon: Database,
    label: 'Backend API',
    text: 'Auth challenges, users, wallets, assets, portfolios, backend vault records, strategies, transactions, risk decisions, reconciliation, notifications, analytics.',
  },
  {
    icon: Activity,
    label: 'Soroban RPC',
    text: 'Vault factory discovery, vault info, share balances, strategy positions, fee and risk configuration, pause state, reward pools, simulation, and submission.',
  },
  {
    icon: Coins,
    label: 'Horizon',
    text: 'Classic Stellar payment submission and transaction verification used during backend reconciliation and payment flows.',
  },
  {
    icon: Layers,
    label: 'Lifecycle separation',
    text: 'Classic payments are reconciled by the backend; Soroban vault actions are confirmed directly on-chain and are not written into backend classic transaction history.',
  },
];

export default function FeaturesPage() {
  return (
    <>
      <MarketingPageHero
        eyebrow="Platform features"
        title="One interface for oversight, authorization, and on-chain action"
        description="Every feature below is wired to a real backend endpoint or configured Soroban contract. Where an integration does not exist yet, the status is stated before you rely on it."
      >
        <div className="flex flex-wrap gap-3">
          <Button asChild>
            <Link href="/connect-wallet">
              Connect wallet
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </Button>
          <Button variant="outline" asChild>
            <Link href="/security">Security model</Link>
          </Button>
        </div>
      </MarketingPageHero>

      <MarketingSection>
        <SectionHeading
          eyebrow="Capabilities"
          title="What is available today"
          description="The active deployment is scoped to transparent, non-custodial operation on the configured Stellar network. Status labels reflect backend and contract reality, not a roadmap."
        />
        <div className="mt-10 grid gap-4 lg:grid-cols-2">
          {CAPABILITY_GROUPS.map((group) => {
            const Icon = group.icon;
            return (
              <div
                key={group.title}
                className="flex flex-col rounded-xl border border-border/80 bg-card p-5 sm:p-6"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <IconTile icon={Icon} />
                    <h2 className="text-base font-semibold tracking-[-0.01em]">{group.title}</h2>
                  </div>
                  <Badge variant={group.statusVariant}>{group.status}</Badge>
                </div>
                <ul className="mt-5 space-y-2.5">
                  {group.points.map((point) => (
                    <li key={point} className="flex items-start gap-2.5 text-sm leading-relaxed">
                      <span
                        aria-hidden="true"
                        className="mt-[0.45rem] size-1.5 shrink-0 rounded-full bg-primary/70"
                      />
                      <span className="text-muted-foreground">{point}</span>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </MarketingSection>

      <MarketingSection className="border-y border-border/60 bg-card/30">
        <div className="grid gap-10 lg:grid-cols-[0.85fr_1.15fr] lg:gap-16">
          <SectionHeading
            eyebrow="Data sources"
            title="Every number has a named origin"
            description={`The interface currently targets ${STELLAR_NETWORK.label}. Production deployments require explicit environment configuration for the backend API and Stellar endpoints.`}
          />
          <div className="space-y-3">
            {ARCHITECTURE_ROWS.map((row) => {
              const Icon = row.icon;
              return (
                <div
                  key={row.label}
                  className="flex gap-4 rounded-xl border border-border/80 bg-background/70 p-5"
                >
                  <div className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground">
                    <Icon className="size-4" aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold">{row.label}</h3>
                    <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{row.text}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </MarketingSection>

      <MarketingSection>
        <div className="rounded-2xl border border-border/80 bg-card p-6 sm:p-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-lg font-semibold tracking-[-0.015em]">
                Known limitations in this deployment
              </h2>
              <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted-foreground">
                These gaps are intentional to disclose, not defects to hide. The app shows an
                explicit unavailable state anywhere they would otherwise be expected.
              </p>
            </div>
            <Button variant="outline" asChild className="shrink-0">
              <Link href="/security">Risk disclosures</Link>
            </Button>
          </div>
          <ul className="mt-6 grid gap-3 sm:grid-cols-2">
            {[
              'No market price, FX, or historical performance feed is integrated.',
              'Generative AI endpoints are not implemented in the backend yet.',
              'Smart contracts are deployed on testnet only and have not been independently audited.',
              'Soroban vault actions do not appear in backend classic payment history.',
              'Notification delivery is in-app only; no email or push channels.',
              'No fiat on-ramp, off-ramp, or DEX trading interface is provided.',
            ].map((item) => (
              <li
                key={item}
                className="rounded-lg border border-border/70 bg-muted/25 px-4 py-3 text-sm leading-relaxed text-muted-foreground"
              >
                {item}
              </li>
            ))}
          </ul>
        </div>
      </MarketingSection>
    </>
  );
}
