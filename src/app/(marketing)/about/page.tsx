import { ArrowRight, ArrowUpRight, Compass, HeartHandshake, Layers, Scale } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { MarketingPageHero } from '@/components/marketing/page-hero';
import { IconTile, MarketingSection, SectionHeading } from '@/components/marketing/section';
import { Button } from '@/components/ui/button';
import { SITE_CONFIG } from '@/config/site';
import { STELLAR_NETWORK } from '@/config/stellar';

export const metadata: Metadata = {
  title: 'About',
  description:
    'Why RehobothWealth exists: a non-custodial, transparent wealth management interface for Stellar and Soroban.',
};

export default function AboutPage() {
  return (
    <>
      <MarketingPageHero
        eyebrow="About RehobothWealth"
        title="Wealth tools should be transparent, calm, and answerable to the people who own the assets."
        description="RehobothWealth is a frontend for non-custodial wealth management on Stellar. It connects your wallet, backend records, and Soroban vault contracts into one interface that makes every number traceable and every financial action explicit."
      >
        <div className="flex flex-wrap gap-3">
          <Button asChild>
            <Link href="/connect-wallet">
              Connect wallet
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </Button>
          <Button variant="outline" asChild>
            <a href={SITE_CONFIG.githubFrontend} target="_blank" rel="noopener noreferrer">
              View frontend source
              <ArrowUpRight className="size-4" aria-hidden="true" />
            </a>
          </Button>
        </div>
      </MarketingPageHero>

      <MarketingSection>
        <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
          <SectionHeading
            eyebrow="Why we build"
            title="On-chain finance needs interfaces that tell the truth"
            description="Self-custody gives people control, but the tools around it often obscure what is happening. Numbers blur together, statuses jump ahead of confirmation, and risk disclosures disappear behind optimistic copy."
          />
          <div className="space-y-4 text-[0.9375rem] leading-relaxed text-muted-foreground">
            <p>
              RehobothWealth takes the opposite approach. Balances come from confirmed records and
              contract reads. Pending activity stays visibly pending until reconciled. When market
              prices, historical series, or AI services are not available, the interface names the
              gap instead of filling it with plausible-looking mock data.
            </p>
            <p>
              We also keep a strict boundary around authority. The frontend never holds private
              keys. AI assistance is explanatory, never autonomous. Every deposit, withdrawal,
              transfer, or vault action requires your wallet&apos;s signature after you review the
              details.
            </p>
            <p>
              The product is developed as three open repositories: this frontend, the NestJS
              backend, and the Soroban smart contracts. Each layer has a clearly documented
              responsibility, and the interface discloses which layer is providing each datum.
            </p>
          </div>
        </div>
      </MarketingSection>

      <MarketingSection className="border-y border-border/60 bg-card/30">
        <SectionHeading
          eyebrow="Principles"
          title="Four commitments that shape every screen"
          align="center"
        />
        <div className="mt-10 grid gap-4 sm:grid-cols-2">
          {[
            {
              icon: Compass,
              title: 'Clarity over decoration',
              description:
                'Financial typography, tabular numerals, explicit network labels, and plain-language statuses take priority over visual noise.',
            },
            {
              icon: Scale,
              title: 'Honesty over completeness',
              description:
                'Empty states, limitations, and unavailable integrations are first-class UI. We do not ship a dashboard with fabricated balances or yields.',
            },
            {
              icon: HeartHandshake,
              title: 'User authority over automation',
              description:
                'Automation can prepare and check work. It cannot sign, submit, or move assets without the wallet owner approving the transaction.',
            },
            {
              icon: Layers,
              title: 'Separation of rails',
              description:
                'Backend-tracked classic Stellar payments and direct Soroban vault calls are never conflated; each shows its own confirmation source and history.',
            },
          ].map((item) => (
            <div
              key={item.title}
              className="rounded-xl border border-border/80 bg-background/70 p-6"
            >
              <IconTile icon={item.icon} />
              <h3 className="mt-4 text-base font-semibold">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {item.description}
              </p>
            </div>
          ))}
        </div>
      </MarketingSection>

      <MarketingSection>
        <div className="grid gap-10 lg:grid-cols-2 lg:gap-16">
          <div>
            <SectionHeading
              eyebrow="System overview"
              title="Three layers, one clear chain of responsibility"
            />
            <div className="mt-8 space-y-4">
              {[
                {
                  name: 'Frontend (this app)',
                  detail:
                    'Wallet connection through Freighter, server-side session cookie handling, typed API access, Soroban simulation and submission, and all user-facing state.',
                },
                {
                  name: 'Backend API',
                  detail:
                    'NestJS service for wallet challenge verification, user and wallet records, portfolios, assets, backend vault records, strategies, risk policy, transaction reconciliation, notifications, and analytics.',
                },
                {
                  name: 'Soroban contracts',
                  detail:
                    'Vault factory, investment vaults, share tokens, asset registry, risk and fee managers, emergency controls, strategy registry and executor, yield distributor, and treasury manager.',
                },
              ].map((layer, index) => (
                <div
                  key={layer.name}
                  className="flex gap-4 rounded-xl border border-border/80 bg-card p-5"
                >
                  <span className="font-mono text-xs font-semibold text-primary">0{index + 1}</span>
                  <div>
                    <h3 className="text-sm font-semibold">{layer.name}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                      {layer.detail}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-2xl border border-border/80 bg-card p-6 sm:p-8">
            <h2 className="text-lg font-semibold tracking-[-0.015em]">Deployment status</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              Transparency about maturity matters as much as transparency about balances.
            </p>
            <dl className="mt-6 space-y-4 text-sm">
              <div className="flex flex-col gap-1 border-b border-border/70 pb-4">
                <dt className="text-xs font-semibold tracking-[0.1em] text-muted-foreground uppercase">
                  Active network
                </dt>
                <dd className="font-medium">{STELLAR_NETWORK.label}</dd>
              </div>
              <div className="flex flex-col gap-1 border-b border-border/70 pb-4">
                <dt className="text-xs font-semibold tracking-[0.1em] text-muted-foreground uppercase">
                  Smart contract status
                </dt>
                <dd className="leading-relaxed text-muted-foreground">
                  A verified testnet deployment record is configured. Contracts have not been
                  independently audited, and no mainnet deployment is supplied.
                </dd>
              </div>
              <div className="flex flex-col gap-1 border-b border-border/70 pb-4">
                <dt className="text-xs font-semibold tracking-[0.1em] text-muted-foreground uppercase">
                  AI service status
                </dt>
                <dd className="leading-relaxed text-muted-foreground">
                  The backend exposes an AI boundary that is not yet implemented. The assistant view
                  provides deterministic explanations from live data and does not pretend to call a
                  generative model.
                </dd>
              </div>
              <div className="flex flex-col gap-1">
                <dt className="text-xs font-semibold tracking-[0.1em] text-muted-foreground uppercase">
                  Market data
                </dt>
                <dd className="leading-relaxed text-muted-foreground">
                  No price, FX, or historical performance feed is integrated. The app reports
                  confirmed asset units and clearly marks valuation and performance as unavailable.
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </MarketingSection>
    </>
  );
}
