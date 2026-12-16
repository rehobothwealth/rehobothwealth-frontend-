import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  Check,
  Coins,
  FileCheck2,
  KeyRound,
  Landmark,
  Layers,
  LineChart,
  LockKeyhole,
  PenLine,
  RadioTower,
  Scale,
  ShieldCheck,
  Sparkles,
  Wallet,
} from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PublicShell } from '@/components/layout/public-shell';
import { IconTile, MarketingSection, SectionHeading } from '@/components/marketing/section';
import { NetworkBadge } from '@/components/shared/network-badge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { STELLAR_NETWORK, explorerContractUrl } from '@/config/stellar';
import { truncateMiddle } from '@/lib/utilities/utils';

export const metadata: Metadata = {
  title: 'Non-custodial wealth management on Stellar · RehobothWealth',
  description:
    'RehobothWealth is a non-custodial, AI-assisted wealth management interface for Stellar and Soroban: transparent vaults, risk-checked transactions, and wallet-authorized actions.',
};

const HERO_STEPS = [
  {
    icon: FileCheck2,
    title: 'Intent created',
    description: 'You choose the asset, vault, and amount. Nothing is submitted yet.',
  },
  {
    icon: ShieldCheck,
    title: 'Risk policy evaluated',
    description: 'The backend applies deterministic limits before anything can be signed.',
  },
  {
    icon: PenLine,
    title: 'Signed in your wallet',
    description: 'Freighter signs locally. Your secret key never reaches this application.',
  },
  {
    icon: RadioTower,
    title: 'Confirmed on-chain',
    description: 'Status advances only after network submission and reconciliation.',
  },
];

const PILLARS = [
  {
    icon: KeyRound,
    title: 'Your keys stay yours',
    description:
      'RehobothWealth never asks for a secret key or recovery phrase. Authentication uses a signed challenge, and every transaction is authorized inside your own Stellar wallet.',
  },
  {
    icon: Scale,
    title: 'Real state, stated honestly',
    description:
      'Balances, vault figures, and activity come from configured APIs and Soroban contracts. When a price feed, history index, or AI service is unavailable, the interface says so instead of inventing numbers.',
  },
  {
    icon: Layers,
    title: 'Two rails, clearly separated',
    description:
      'Backend-tracked Stellar payments and direct Soroban vault actions follow different lifecycles. Each flow shows its own status, hash, and confirmation source so you always know what happened.',
  },
];

const HOW_IT_WORKS = [
  {
    step: '01',
    title: 'Connect and verify',
    description:
      'Connect Freighter, confirm you are on the supported Stellar network, then sign a one-time challenge. A server-side session is created only after the backend verifies the signature.',
  },
  {
    step: '02',
    title: 'Explore assets and vaults',
    description:
      'Review supported assets from the registry, inspect backend-owned vault records, and read on-chain Soroban vault state directly from the configured network.',
  },
  {
    step: '03',
    title: 'Create, review, authorize',
    description:
      'Build a transaction intent, review its asset, amount, accounts, memo, and network, then authorize it. Risk checks run before your wallet is asked to sign.',
  },
  {
    step: '04',
    title: 'Submit and reconcile',
    description:
      'Your wallet signs locally. The transaction is submitted to Stellar, tracked through submission and reconciliation, and only marked confirmed once verified.',
  },
];

const FEATURES = [
  {
    icon: Wallet,
    title: 'Wallet-native identity',
    description:
      'Connect Freighter, validate network passphrases, and complete a SEP-53 challenge-response login. Sessions live in an httpOnly cookie rather than browser storage.',
  },
  {
    icon: Landmark,
    title: 'Soroban vault interactions',
    description:
      'Read vault info, token metadata, pause state, and reward pools. Preview deposits and withdrawals with simulation, then sign contract calls from your wallet.',
  },
  {
    icon: ShieldCheck,
    title: 'Risk-checked transaction pipeline',
    description:
      'Backend-recorded deposits, withdrawals, and transfers move through pending, authorized, submitted, and reconciled states with explicit risk decisions.',
  },
  {
    icon: Coins,
    title: 'Portfolio and asset organization',
    description:
      'Group owned portfolios and vault records, filter the supported asset registry, and keep confirmed on-chain units distinct from estimated valuations.',
  },
  {
    icon: LineChart,
    title: 'Analytics without guesswork',
    description:
      'Lifecycle counts, status breakdowns, and confirmed net units come from reconciled records. Missing market data is reported as a limitation, not filled with mock performance.',
  },
  {
    icon: Sparkles,
    title: 'AI assistant with guardrails',
    description:
      'Ask for explanations of portfolio activity, vault mechanics, and strategy concepts. The assistant is informational only and never signs or submits financial transactions.',
  },
];

const CONTRACT_HIGHLIGHTS = [
  {
    key: 'vaultFactory',
    label: 'Vault Factory',
    description: 'Discovers vaults and their share tokens.',
  },
  {
    key: 'assetRegistry',
    label: 'Asset Registry',
    description: 'Records supported assets and decimals.',
  },
  {
    key: 'riskManager',
    label: 'Risk Manager',
    description: 'Exposes effective deposit and exposure limits.',
  },
  {
    key: 'feeManager',
    label: 'Fee Manager',
    description: 'Holds management and performance fee configuration.',
  },
  {
    key: 'yieldDistributor',
    label: 'Yield Distributor',
    description: 'Tracks reward pools and claimable balances.',
  },
  {
    key: 'emergencyManager',
    label: 'Emergency Manager',
    description: 'Controls pause states for deposits and vaults.',
  },
] as const;

const ECOSYSTEM = [
  {
    icon: Activity,
    title: 'Horizon',
    description:
      'Classic Stellar payments are submitted and reconciled against Horizon so confirmation reflects real ledger state.',
  },
  {
    icon: Layers,
    title: 'Soroban',
    description:
      'Vault reads and actions target Soroban RPC with transaction simulation, resource fees, and auth footprints.',
  },
  {
    icon: Wallet,
    title: 'Freighter',
    description:
      'Freighter holds your keys and signs challenges and transaction XDRs locally after you review them.',
  },
  {
    icon: KeyRound,
    title: 'SEP-53',
    description:
      'Login challenges use standard Stellar message signing so wallet ownership is proven without sharing secrets.',
  },
];

const AI_GUARDRAILS = [
  'Explanations are informational, not guarantees of future outcomes.',
  'The assistant cannot sign, approve, or submit transactions on its own.',
  'Any recommendation must pass backend risk validation and your explicit approval.',
  'Unavailable AI services and missing data are labelled plainly in the interface.',
];

export default function HomePage() {
  const contractEntries = CONTRACT_HIGHLIGHTS.map((item) => ({
    ...item,
    id: STELLAR_NETWORK.contracts[item.key],
  })).filter((item): item is typeof item & { id: string } => Boolean(item.id));

  return (
    <PublicShell>
      <section className="bg-hero-glow relative overflow-hidden border-b border-border/60">
        <div
          aria-hidden="true"
          className="bg-grid-faint pointer-events-none absolute inset-0 opacity-60 [mask-image:radial-gradient(ellipse_at_top,black_15%,transparent_70%)]"
        />
        <div className="relative mx-auto grid w-full max-w-7xl items-center gap-14 px-5 py-16 sm:px-8 sm:py-20 lg:grid-cols-[1.06fr_0.94fr] lg:gap-12 lg:py-28">
          <div className="animate-fade-in">
            <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/8 px-3 py-1 text-xs font-medium text-primary">
              <Sparkles className="size-3.5" aria-hidden="true" />
              Non-custodial · Stellar &amp; Soroban
            </div>
            <h1 className="mt-5 text-4xl font-semibold tracking-[-0.04em] text-balance sm:text-5xl lg:text-[3.45rem] lg:leading-[1.03]">
              Your wealth stays yours.{' '}
              <span className="text-gradient-brand">Every move, authorized by you.</span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-[1.0625rem]">
              RehobothWealth brings portfolio clarity, transparent Soroban vaults, and risk-checked
              transaction flows into one calm interface — with your wallet holding the keys at every
              step.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Button size="lg" asChild>
                <Link href="/connect-wallet">
                  Connect wallet
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              </Button>
              <Button size="lg" variant="outline" asChild>
                <Link href="/features">Explore the platform</Link>
              </Button>
            </div>
            <ul className="mt-8 grid gap-2.5 text-sm text-muted-foreground sm:grid-cols-2">
              {[
                'Never asks for a secret key or recovery phrase',
                'Every transaction signed in your own wallet',
                'On-chain figures read from configured contracts',
                'Missing data disclosed, never fabricated',
              ].map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <Check className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="animate-slide-up relative lg:pl-4">
            <div
              aria-hidden="true"
              className="absolute -inset-6 -z-10 rounded-[2rem] bg-[radial-gradient(60%_60%_at_70%_20%,color-mix(in_oklab,var(--primary)_18%,transparent),transparent_72%)] blur-2xl"
            />
            <div className="relative rounded-2xl border border-border/80 bg-card/85 p-2 shadow-[0_24px_70px_-30px_rgb(0_0_0/0.35)] backdrop-blur">
              <div className="rounded-[calc(var(--radius-xl))] border border-border/70 bg-background/85 p-5 sm:p-6">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[0.6875rem] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
                      Authorization flow
                    </p>
                    <h2 className="mt-1 text-lg font-semibold tracking-[-0.015em]">
                      You approve every financial action
                    </h2>
                  </div>
                  <NetworkBadge className="hidden sm:inline-flex" />
                </div>
                <ol className="mt-6 space-y-1">
                  {HERO_STEPS.map((step, index) => {
                    const Icon = step.icon;
                    return (
                      <li key={step.title} className="relative flex gap-3.5 pb-5 last:pb-0">
                        {index < HERO_STEPS.length - 1 ? (
                          <span
                            aria-hidden="true"
                            className="absolute top-9 left-[1.0625rem] h-[calc(100%-2.25rem)] w-px bg-border"
                          />
                        ) : null}
                        <div className="relative flex size-9 shrink-0 items-center justify-center rounded-lg border border-primary/20 bg-primary/10 text-primary">
                          <Icon className="size-4" aria-hidden="true" />
                        </div>
                        <div className="min-w-0 pt-0.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-sm font-semibold">{step.title}</p>
                            <span className="font-mono text-[0.625rem] text-muted-foreground">
                              0{index + 1}
                            </span>
                          </div>
                          <p className="mt-0.5 text-[0.8125rem] leading-relaxed text-muted-foreground">
                            {step.description}
                          </p>
                        </div>
                      </li>
                    );
                  })}
                </ol>
                <div className="mt-5 flex items-center gap-2.5 rounded-lg border border-border/80 bg-muted/35 px-3.5 py-2.5 text-xs leading-relaxed text-muted-foreground">
                  <LockKeyhole className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
                  No action is signed or submitted without your wallet approval.
                </div>
              </div>
            </div>
            <div className="absolute -bottom-5 -left-3 hidden items-center gap-2 rounded-xl border border-border bg-card px-3.5 py-2.5 text-xs font-medium shadow-lg sm:flex lg:-left-6">
              <span className="flex size-6 items-center justify-center rounded-full bg-success/12 text-success">
                <ShieldCheck className="size-3.5" aria-hidden="true" />
              </span>
              Deterministic risk checks before submission
            </div>
          </div>
        </div>
        <div className="relative border-t border-border/60 bg-card/35">
          <div className="mx-auto grid w-full max-w-7xl divide-y divide-border/60 px-5 sm:grid-cols-2 sm:divide-y-0 sm:px-8 lg:grid-cols-4 lg:divide-x">
            {[
              { label: 'Wallet model', value: 'Non-custodial', detail: 'Keys stay in Freighter' },
              {
                label: 'Network',
                value: STELLAR_NETWORK.label,
                detail: 'Clearly shown across the app',
              },
              {
                label: 'Contract calls',
                value: 'Simulated first',
                detail: 'Review before signing',
              },
              {
                label: 'Data integrity',
                value: 'No mock balances',
                detail: 'Live state or explicit empty',
              },
            ].map((item) => (
              <div key={item.label} className="px-0 py-5 sm:px-5 sm:first:pl-0 lg:py-6">
                <p className="text-[0.6875rem] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
                  {item.label}
                </p>
                <p className="mt-1.5 text-lg font-semibold tracking-[-0.015em]">{item.value}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">{item.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <MarketingSection>
        <SectionHeading
          eyebrow="Built for clarity"
          title="A calmer interface for on-chain wealth"
          description="Most DeFi dashboards blur estimates into facts and hide what signing actually does. RehobothWealth separates confirmed state, pending actions, and unavailable data so decisions are made on what is real."
        />
        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {PILLARS.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <div
                key={pillar.title}
                className="rounded-xl border border-border/80 bg-card p-6 shadow-[0_1px_2px_rgb(0_0_0/0.03)] transition-colors hover:border-primary/25"
              >
                <IconTile icon={Icon} />
                <h3 className="mt-4 text-base font-semibold tracking-[-0.01em]">{pillar.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {pillar.description}
                </p>
              </div>
            );
          })}
        </div>
      </MarketingSection>

      <MarketingSection className="border-y border-border/60 bg-card/30">
        <SectionHeading
          eyebrow="How it works"
          title="From wallet connection to confirmed transaction"
          description="Every flow follows the same principle: understand first, authorize explicitly, then verify on the network."
        />
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {HOW_IT_WORKS.map((item) => (
            <div
              key={item.step}
              className="relative rounded-xl border border-border/80 bg-background/70 p-5"
            >
              <span className="font-mono text-xs font-semibold tracking-[0.1em] text-primary">
                {item.step}
              </span>
              <h3 className="mt-3 text-base font-semibold tracking-[-0.01em]">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {item.description}
              </p>
            </div>
          ))}
        </div>
      </MarketingSection>

      <MarketingSection>
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <SectionHeading
            eyebrow="Platform capabilities"
            title="Everything you need to oversee your wealth"
            description="Purpose-built modules for identity, vaults, transactions, analytics, and assistance — each wired to real backend endpoints or on-chain contracts."
          />
          <Button variant="outline" asChild className="self-start lg:self-auto">
            <Link href="/features">
              Compare all features
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </Button>
        </div>
        <div className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature) => {
            const Icon = feature.icon;
            return (
              <div
                key={feature.title}
                className="rounded-xl border border-border/80 bg-card p-5 transition-colors hover:border-primary/25"
              >
                <div className="flex items-start justify-between gap-3">
                  <IconTile icon={Icon} />
                  <Badge variant="outline">In the app</Badge>
                </div>
                <h3 className="mt-4 text-base font-semibold tracking-[-0.01em]">{feature.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {feature.description}
                </p>
              </div>
            );
          })}
        </div>
      </MarketingSection>

      <MarketingSection className="bg-sidebar text-sidebar-foreground">
        <div
          aria-hidden="true"
          className="bg-grid-faint pointer-events-none absolute inset-0 opacity-25"
        />
        <div className="relative grid gap-10 lg:grid-cols-[1fr_0.9fr] lg:gap-16">
          <div>
            <p className="text-[0.6875rem] font-semibold tracking-[0.16em] text-sidebar-primary uppercase">
              Security model
            </p>
            <h2 className="mt-2.5 text-2xl font-semibold tracking-[-0.03em] text-balance text-white sm:text-3xl lg:text-[2.1rem] lg:leading-[1.15]">
              Non-custodial by architecture, not by slogan
            </h2>
            <p className="mt-4 max-w-xl text-[0.9375rem] leading-relaxed text-sidebar-foreground/75">
              The frontend never receives, stores, or transmits private keys. It coordinates with
              your wallet, presents complete transaction details, and records outcomes honestly.
            </p>
            <ul className="mt-7 space-y-3.5">
              {[
                'Challenge-response wallet login verified by the backend before a session exists.',
                'Session tokens kept in an httpOnly, SameSite cookie — never in local or session storage.',
                'Server-side API proxy keeps backend credentials and URLs out of the browser bundle.',
                'Transaction hashes attached only after your wallet signs and the network accepts.',
              ].map((item) => (
                <li
                  key={item}
                  className="flex items-start gap-3 text-sm leading-relaxed text-sidebar-foreground/85"
                >
                  <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-sidebar-primary/15 text-sidebar-primary">
                    <Check className="size-3" aria-hidden="true" />
                  </span>
                  {item}
                </li>
              ))}
            </ul>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild>
                <Link href="/security">
                  Read the security page
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              </Button>
              <Button
                variant="outline"
                asChild
                className="border-white/15 bg-white/[0.03] text-white hover:border-white/25 hover:bg-white/[0.08] hover:text-white"
              >
                <Link href="/connect-wallet">Connect Freighter</Link>
              </Button>
            </div>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/[0.035] p-5 backdrop-blur sm:p-6">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <ShieldCheck className="size-4 text-sidebar-primary" aria-hidden="true" />
              Non-negotiable rules
            </div>
            <div className="mt-5 space-y-3">
              {[
                {
                  title: 'Never request secrets',
                  text: 'No secret keys, recovery phrases, or wallet exports — ever.',
                },
                {
                  title: 'Never trust an unverified address',
                  text: 'A wallet only becomes part of your identity after a valid signature is verified.',
                },
                {
                  title: 'Never execute silently',
                  text: 'AI recommendations and intents cannot bypass risk checks or your explicit approval.',
                },
                {
                  title: 'Never claim unearned assurance',
                  text: 'Smart contracts in this deployment have not been independently audited, and mainnet is not deployed.',
                },
              ].map((rule, index) => (
                <div
                  key={rule.title}
                  className="rounded-lg border border-white/8 bg-black/15 px-4 py-3.5"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono text-[0.625rem] text-sidebar-primary">
                      0{index + 1}
                    </span>
                    <p className="text-sm font-medium text-white">{rule.title}</p>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-sidebar-foreground/70">
                    {rule.text}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </MarketingSection>

      <MarketingSection>
        <div className="grid gap-10 lg:grid-cols-[0.95fr_1.05fr] lg:gap-16">
          <div>
            <SectionHeading
              eyebrow="Investment vaults"
              title="Transparent vault mechanics, read straight from Soroban"
              description="Vaults in the smart-contract system are separate from backend vault records. On-chain views read contract storage directly: total assets, idle capital, deployed capital, shares, share price, pause state, and strategy positions."
            />
            <dl className="mt-8 grid gap-4 sm:grid-cols-2">
              {[
                ['Share accounting', 'Non-transferable vault shares with on-chain price scaling.'],
                ['Deposit previews', 'Simulation returns expected shares before you sign.'],
                ['Withdrawals', 'Redeem shares with a minimum assets-out guard against slippage.'],
                ['Rewards', 'Claimable yield is read from the YieldDistributor pool per vault.'],
              ].map(([term, detail]) => (
                <div key={term} className="rounded-lg border border-border/80 bg-card p-4">
                  <dt className="text-sm font-semibold">{term}</dt>
                  <dd className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{detail}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-5 text-xs leading-relaxed text-muted-foreground">
              Vault figures shown in the app are fetched live. Marketing pages intentionally display
              no fabricated TVL, APY, or performance numbers.
            </p>
          </div>
          <div className="rounded-2xl border border-border/80 bg-card p-5 shadow-[0_1px_2px_rgb(0_0_0/0.03)] sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold">Verified deployment contracts</h3>
              <NetworkBadge />
            </div>
            {contractEntries.length > 0 ? (
              <>
                <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
                  {contractEntries.map((entry) => (
                    <a
                      key={entry.key}
                      href={explorerContractUrl(entry.id)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group rounded-lg border border-border/80 bg-background/60 p-3.5 transition-colors hover:border-primary/30"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-semibold">{entry.label}</p>
                        <ArrowUpRight
                          className="size-3.5 text-muted-foreground transition-colors group-hover:text-primary"
                          aria-hidden="true"
                        />
                      </div>
                      <p className="mt-1 text-[0.6875rem] leading-relaxed text-muted-foreground">
                        {entry.description}
                      </p>
                      <p className="mt-2 font-mono text-[0.625rem] text-muted-foreground">
                        {truncateMiddle(entry.id, 8, 6)}
                      </p>
                    </a>
                  ))}
                </div>
                {STELLAR_NETWORK.deploymentSource ? (
                  <p className="mt-4 text-[0.6875rem] leading-relaxed text-muted-foreground">
                    Source: {STELLAR_NETWORK.deploymentSource}
                    {STELLAR_NETWORK.deployedAt ? ` · deployed ${STELLAR_NETWORK.deployedAt}` : ''}
                  </p>
                ) : null}
              </>
            ) : (
              <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
                No contract IDs are configured for {STELLAR_NETWORK.label}. Set the contract
                environment variables to enable on-chain vault views and actions.
              </p>
            )}
          </div>
        </div>
      </MarketingSection>

      <MarketingSection className="border-y border-border/60 bg-card/30">
        <SectionHeading
          eyebrow="Stellar ecosystem"
          title="Native to Stellar. Grounded in Soroban."
          description="RehobothWealth is built on Stellar's payment rails and Soroban smart contracts, using standard wallet signing instead of custom key handling."
          align="center"
        />
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {ECOSYSTEM.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="rounded-xl border border-border/80 bg-background/70 p-5"
              >
                <IconTile icon={Icon} />
                <h3 className="mt-4 text-base font-semibold">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {item.description}
                </p>
              </div>
            );
          })}
        </div>
      </MarketingSection>

      <MarketingSection>
        <div className="overflow-hidden rounded-2xl border border-border/80 bg-card shadow-[0_1px_2px_rgb(0_0_0/0.03)]">
          <div className="grid lg:grid-cols-2">
            <div className="border-b border-border/70 p-6 sm:p-8 lg:border-r lg:border-b-0 lg:p-10">
              <div className="inline-flex items-center gap-2 rounded-full border border-info/20 bg-info/8 px-3 py-1 text-xs font-medium text-info">
                <Sparkles className="size-3.5" aria-hidden="true" />
                AI-assisted wealth management
              </div>
              <h2 className="mt-4 text-2xl font-semibold tracking-[-0.03em] text-balance sm:text-3xl">
                Explanations you can question. Actions you still control.
              </h2>
              <p className="mt-4 text-[0.9375rem] leading-relaxed text-muted-foreground">
                Markets and vaults are easier to navigate when someone explains what you are looking
                at. RehobothWealth&apos;s assistant is designed to summarize real account data,
                explain vault mechanics, and outline opportunities with their risks — while staying
                strictly outside the signing path.
              </p>
              <ul className="mt-6 space-y-3">
                {AI_GUARDRAILS.map((item) => (
                  <li key={item} className="flex items-start gap-2.5 text-sm leading-relaxed">
                    <Check className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                    <span className="text-muted-foreground">{item}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="bg-muted/25 p-6 sm:p-8 lg:p-10">
              <div className="rounded-xl border border-border/80 bg-background p-5 shadow-sm">
                <p className="text-xs font-semibold tracking-[0.12em] text-muted-foreground uppercase">
                  Illustrative example · not live output
                </p>
                <p className="mt-3 rounded-lg bg-muted/60 px-3.5 py-2.5 text-sm">
                  What should I check before depositing into a vault?
                </p>
                <div className="mt-4 space-y-2.5 text-sm leading-relaxed text-muted-foreground">
                  <p>
                    Start with the vault&apos;s on-chain state: whether it is active, whether
                    deposits are paused, and how assets are split between idle balances and deployed
                    strategy positions.
                  </p>
                  <p>
                    Then review your own limits. The deposit form simulates the call to estimate
                    shares, shows contract risk limits, and lets you set a minimum-shares guard
                    before Freighter asks for your signature.
                  </p>
                </div>
              </div>
              <div className="mt-4 rounded-lg border border-warning/30 bg-warning/8 px-4 py-3 text-xs leading-relaxed">
                <span className="font-medium">Current deployment status:</span> generative AI
                endpoints are not enabled in the backend. The assistant screen provides
                deterministic explanations from your live data and clearly labels unavailable AI
                actions instead of simulating a chat response.
              </div>
            </div>
          </div>
        </div>
      </MarketingSection>

      <MarketingSection className="pt-0">
        <div className="bg-hero-glow relative overflow-hidden rounded-2xl border border-primary/20 px-6 py-12 text-center sm:px-10 sm:py-16">
          <div
            aria-hidden="true"
            className="bg-grid-faint pointer-events-none absolute inset-0 opacity-50 [mask-image:radial-gradient(ellipse_at_center,black,transparent_78%)]"
          />
          <div className="relative mx-auto max-w-2xl">
            <div className="mx-auto inline-flex size-12 items-center justify-center rounded-2xl border border-primary/20 bg-primary/10 text-primary">
              <Wallet className="size-5" aria-hidden="true" />
            </div>
            <h2 className="mt-5 text-2xl font-semibold tracking-[-0.03em] text-balance sm:text-3xl">
              Start with your own wallet.
            </h2>
            <p className="mt-3 text-[0.9375rem] leading-relaxed text-muted-foreground">
              Connect Freighter, sign a one-time challenge, and explore your dashboard with live
              state from the configured network. Nothing moves without your signature.
            </p>
            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <Button size="lg" asChild>
                <Link href="/connect-wallet">
                  Connect wallet
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              </Button>
              <Button size="lg" variant="outline" asChild>
                <Link href="/security">Review the security model</Link>
              </Button>
            </div>
          </div>
        </div>
      </MarketingSection>
    </PublicShell>
  );
}
