import {
  ArrowRight,
  Check,
  CircleAlert,
  FileCheck2,
  KeyRound,
  LockKeyhole,
  PenLine,
  RadioTower,
  Scale,
  ServerCog,
  ShieldCheck,
  TriangleAlert,
  Wallet,
} from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { MarketingPageHero } from '@/components/marketing/page-hero';
import { MarketingSection, SectionHeading } from '@/components/marketing/section';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { SITE_CONFIG } from '@/config/site';
import { STELLAR_NETWORK } from '@/config/stellar';

export const metadata: Metadata = {
  title: 'Security',
  description:
    'How RehobothWealth protects wallet ownership, sessions, and transaction authorization — and the risks that remain.',
};

const AUTH_STEPS = [
  {
    icon: Wallet,
    title: 'Connect Freighter',
    text: 'The app requests your public address and network details. No secret key or recovery phrase is ever requested, read, or stored.',
  },
  {
    icon: FileCheck2,
    title: 'Receive a backend challenge',
    text: 'The backend creates a single-use challenge bound to your address, the configured Stellar network, a nonce, and an expiry time.',
  },
  {
    icon: PenLine,
    title: 'Sign with SEP-53',
    text: 'Freighter signs the challenge message locally. Only the signature and challenge ID are sent back to the backend.',
  },
  {
    icon: ServerCog,
    title: 'Server-side session',
    text: 'After signature verification, the backend issues a short-lived token. The frontend stores it only in an httpOnly, SameSite=Lax cookie.',
  },
];

const TX_CONTROLS = [
  'Transaction summaries show asset, amount, source and destination accounts, memo, and network before signing.',
  'Classic payment intents must pass deterministic backend risk evaluation before authorization and submission.',
  'Soroban contract calls are simulated before signing so you can review expected results, fees, and auth requirements.',
  'Vault deposit and withdrawal forms support minimum-share and minimum-asset slippage guards.',
  'Success is never shown before the network confirms; pending and submitted states remain visible.',
  'The AI assistant cannot sign, authorize, or submit transactions and cannot bypass risk controls.',
];

const BROWSER_CONTROLS = [
  'Content Security Policy restricts scripts and connections to this app and configured Stellar endpoints.',
  'Security headers include frame denial, MIME sniffing protection, referrer policy, and restrictive permissions policy.',
  'Backend API URL and session token remain server-side through a same-origin BFF proxy.',
  'All user input is validated before submission, while backend and contract validation remain authoritative.',
  'No untrusted HTML is rendered; user-provided labels and descriptions are rendered as text.',
];

export default function SecurityPage() {
  return (
    <>
      <MarketingPageHero
        eyebrow="Security & disclosures"
        title="Security is a boundary, not a badge."
        description="RehobothWealth protects your assets by keeping keys in your wallet, keeping session credentials out of browser storage, and keeping every financial action subject to your explicit approval. This page also states plainly what is not yet guaranteed."
      >
        <div className="flex flex-wrap gap-3">
          <Button asChild>
            <Link href="/connect-wallet">
              Connect wallet
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </Button>
          <Button variant="outline" asChild>
            <Link href="/features">See capability status</Link>
          </Button>
        </div>
      </MarketingPageHero>

      <MarketingSection className="pb-10">
        <Alert variant="warning">
          <TriangleAlert aria-hidden="true" />
          <div className="space-y-1">
            <AlertTitle>Audit and network disclosure</AlertTitle>
            <AlertDescription>
              The smart contracts configured for this project have{' '}
              <strong>not been independently audited</strong>. No mainnet contract deployment is
              configured. The active network is <strong>{STELLAR_NETWORK.label}</strong>
              {STELLAR_NETWORK.isTestNetwork
                ? ' — testnet assets have no real-world value. Do not use this deployment with assets you cannot afford to lose.'
                : '. Do not assume audit status or production readiness without independent verification.'}
            </AlertDescription>
          </div>
        </Alert>
      </MarketingSection>

      <MarketingSection className="pt-6">
        <SectionHeading
          eyebrow="Key handling"
          title="What we never ask for"
          description="Self-custody only works if the interface never becomes a place where secrets can leak. RehobothWealth is designed around that constraint."
        />
        <div className="mt-8 grid gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-destructive/25 bg-destructive/5 p-6">
            <div className="flex items-center gap-2.5">
              <CircleAlert className="size-4 text-destructive" aria-hidden="true" />
              <h3 className="text-sm font-semibold">Never requested or stored</h3>
            </div>
            <ul className="mt-4 space-y-2.5 text-sm text-muted-foreground">
              {[
                'Wallet secret keys or recovery phrases',
                'Keystore files or wallet exports',
                'Private keys in local storage, session storage, cookies, or environment variables',
                'Unlimited token approvals (vault shares are non-transferable and no approval flow is offered)',
              ].map((item) => (
                <li key={item} className="flex gap-2.5">
                  <span
                    aria-hidden="true"
                    className="mt-2 size-1.5 shrink-0 rounded-full bg-destructive/70"
                  />
                  {item}
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-xl border border-success/25 bg-success/5 p-6">
            <div className="flex items-center gap-2.5">
              <LockKeyhole className="size-4 text-success" aria-hidden="true" />
              <h3 className="text-sm font-semibold">Requested and verified</h3>
            </div>
            <ul className="mt-4 space-y-2.5 text-sm text-muted-foreground">
              {[
                'Your public Stellar address (G…) from Freighter',
                'Network details to verify the wallet matches the supported network',
                'A SEP-53 signature over a backend-issued challenge message',
                'A signed transaction XDR for each financial action you explicitly approve',
              ].map((item) => (
                <li key={item} className="flex gap-2.5">
                  <Check className="mt-0.5 size-4 shrink-0 text-success" aria-hidden="true" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </MarketingSection>

      <MarketingSection className="border-y border-border/60 bg-card/30">
        <SectionHeading
          eyebrow="Authentication"
          title="Proof of ownership before any session exists"
          description="A wallet address alone is public information. It is never trusted as proof of identity until a valid signature over a backend challenge has been verified."
        />
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {AUTH_STEPS.map((step, index) => {
            const Icon = step.icon;
            return (
              <div
                key={step.title}
                className="relative rounded-xl border border-border/80 bg-background/70 p-5"
              >
                <div className="flex items-center justify-between">
                  <div className="flex size-9 items-center justify-center rounded-lg border border-primary/15 bg-primary/8 text-primary">
                    <Icon className="size-4" aria-hidden="true" />
                  </div>
                  <span className="font-mono text-[0.6875rem] text-muted-foreground">
                    0{index + 1}
                  </span>
                </div>
                <h3 className="mt-4 text-sm font-semibold">{step.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{step.text}</p>
              </div>
            );
          })}
        </div>
      </MarketingSection>

      <MarketingSection>
        <div className="grid gap-10 lg:grid-cols-2 lg:gap-16">
          <div>
            <SectionHeading
              eyebrow="Transaction safety"
              title="Explicit authorization at every financial step"
              description="The frontend never holds signing authority. It prepares, explains, and submits only what you approve in Freighter."
            />
            <ul className="mt-7 space-y-3.5">
              {TX_CONTROLS.map((item) => (
                <li key={item} className="flex items-start gap-3 text-sm leading-relaxed">
                  <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                  <span className="text-muted-foreground">{item}</span>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <SectionHeading
              eyebrow="Browser & application"
              title="Defense in depth around the interface"
              description="Client-side safeguards reduce exposure but never replace backend authorization or smart-contract enforcement."
            />
            <ul className="mt-7 space-y-3.5">
              {BROWSER_CONTROLS.map((item) => (
                <li key={item} className="flex items-start gap-3 text-sm leading-relaxed">
                  <KeyRound className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                  <span className="text-muted-foreground">{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </MarketingSection>

      <MarketingSection className="border-y border-border/60 bg-card/30">
        <div className="grid gap-10 lg:grid-cols-[1fr_1fr] lg:gap-16">
          <div>
            <SectionHeading
              eyebrow="Data integrity"
              title="Honest state is part of security"
              description="Misleading numbers lead to bad financial decisions. The interface refuses to fabricate portfolio values, APYs, transaction records, or performance."
            />
            <div className="mt-6 space-y-3 text-sm leading-relaxed text-muted-foreground">
              <p>
                Confirmed balances are shown in native asset units from reconciled backend records
                and direct contract reads. Without a price feed, no fiat valuation is invented — the
                interface explains that valuation is unavailable.
              </p>
              <p>
                On-chain vault actions are confirmed through Soroban RPC and are not written into
                the backend&apos;s classic transaction history. Each screen identifies which
                confirmation source applies.
              </p>
            </div>
          </div>
          <div className="space-y-4">
            <div className="rounded-xl border border-border/80 bg-background/70 p-5">
              <div className="flex items-center gap-2.5">
                <Scale className="size-4 text-primary" aria-hidden="true" />
                <h3 className="text-sm font-semibold">Smart contract risk</h3>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                Smart contracts can contain bugs, economic design flaws, or unexpected interactions.
                Pause controls and risk limits reduce some risks but do not eliminate them. Contract
                errors are surfaced with their documented meanings instead of generic success
                messages.
              </p>
            </div>
            <div className="rounded-xl border border-border/80 bg-background/70 p-5">
              <div className="flex items-center gap-2.5">
                <RadioTower className="size-4 text-primary" aria-hidden="true" />
                <h3 className="text-sm font-semibold">Network and wallet risk</h3>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                Your wallet and its recovery phrase are your responsibility. Verify the active
                network in both the app header and your wallet before signing. A compromised device
                or malicious wallet extension can bypass any web interface&apos;s protections.
              </p>
            </div>
          </div>
        </div>
      </MarketingSection>

      <MarketingSection>
        <div className="rounded-2xl border border-border/80 bg-card p-6 sm:p-8">
          <h2 className="text-lg font-semibold tracking-[-0.015em]">Reporting a security issue</h2>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground">
            If you believe you have found a vulnerability, please avoid posting exploit details in a
            public issue. Contact the maintainers privately at{' '}
            <a
              href={`mailto:${SITE_CONFIG.supportEmail}`}
              className="font-medium text-primary underline-offset-4 hover:underline"
            >
              {SITE_CONFIG.supportEmail}
            </a>{' '}
            or through the repository&apos;s private security reporting channel with steps to
            reproduce and the potential impact.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Button variant="outline" asChild>
              <a href={SITE_CONFIG.githubFrontend} target="_blank" rel="noopener noreferrer">
                Frontend repository
              </a>
            </Button>
            <Button variant="outline" asChild>
              <a href={SITE_CONFIG.githubContracts} target="_blank" rel="noopener noreferrer">
                Smart contract repository
              </a>
            </Button>
          </div>
        </div>
      </MarketingSection>
    </>
  );
}
