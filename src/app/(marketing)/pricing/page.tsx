import { ArrowRight, Check, CircleAlert, Coins, Landmark, ReceiptText, Wallet } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { MarketingPageHero } from '@/components/marketing/page-hero';
import { MarketingSection, SectionHeading } from '@/components/marketing/section';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { STELLAR_NETWORK } from '@/config/stellar';

export const metadata: Metadata = {
  title: 'Pricing',
  description:
    'How costs work on RehobothWealth: no interface subscription in this deployment, transparent on-chain vault fees, and Stellar network fees shown before signing.',
};

const FAQS = [
  {
    question: 'Does RehobothWealth charge a subscription fee?',
    answer:
      'Not in this deployment. There is no paid plan, account fee, or subscription checkout in the interface. If commercial terms are introduced later, they will be documented before any payment is requested.',
  },
  {
    question: 'Where do vault fees come from?',
    answer:
      'Vault management and performance fees are configured on-chain through the FeeManager contract. The smart-contract system caps these configuration values, and the app reads the active configuration from the configured network rather than assuming fixed rates.',
  },
  {
    question: 'Who pays Stellar network fees?',
    answer:
      'Every submitted Stellar transaction pays network fees to the Stellar network, not to RehobothWealth. Classic payments use the base fee plus any memo requirements; Soroban calls include resource fees estimated during simulation. The relevant fee is shown in the review step before your wallet signs.',
  },
  {
    question: 'Why do some features show unavailable instead of a price?',
    answer:
      'Market pricing, historical performance, fiat on-ramps, and generative AI endpoints are not integrated into this deployment. Rather than inventing values or charges, the interface states that the data or service is unavailable.',
  },
];

export default function PricingPage() {
  return (
    <>
      <MarketingPageHero
        eyebrow="Pricing & costs"
        title="No invented plans. Just the costs that actually exist."
        description="This deployment has no subscription paywall. The only costs involved are the on-chain vault fees configured in the smart contracts and the Stellar network fees required to submit transactions — both are disclosed before you sign."
      >
        <div className="flex flex-wrap gap-3">
          <Button asChild>
            <Link href="/connect-wallet">
              Connect wallet
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </Button>
          <Button variant="outline" asChild>
            <Link href="/vaults">Inspect vaults</Link>
          </Button>
        </div>
      </MarketingPageHero>

      <MarketingSection>
        <div className="grid gap-4 lg:grid-cols-3">
          <div className="flex flex-col rounded-2xl border border-primary/30 bg-card p-6 shadow-[0_12px_40px_-24px_color-mix(in_oklab,var(--primary)_45%,transparent)] sm:p-7">
            <div className="flex items-center justify-between gap-2">
              <div className="flex size-10 items-center justify-center rounded-lg border border-primary/15 bg-primary/8 text-primary">
                <Wallet className="size-4" aria-hidden="true" />
              </div>
              <Badge variant="success">Current deployment</Badge>
            </div>
            <h2 className="mt-5 text-lg font-semibold tracking-[-0.015em]">Interface access</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              Connect your own wallet and use the dashboard, vaults, transaction pipeline, and
              analytics without a RehobothWealth subscription.
            </p>
            <div className="mt-5 flex items-baseline gap-2">
              <span className="text-3xl font-semibold tracking-[-0.03em]">$0</span>
              <span className="text-sm text-muted-foreground">
                interface fee in this deployment
              </span>
            </div>
            <ul className="mt-6 space-y-2.5 text-sm text-muted-foreground">
              {[
                'No account fee or paid tier',
                'No deposit or withdrawal fee charged by this interface',
                'No paid AI subscription offered',
                'You pay network fees directly to Stellar',
              ].map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <Check className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                  {item}
                </li>
              ))}
            </ul>
          </div>

          <div className="flex flex-col rounded-2xl border border-border/80 bg-card p-6 sm:p-7">
            <div className="flex size-10 items-center justify-center rounded-lg border border-border bg-muted/40 text-foreground">
              <Landmark className="size-4" aria-hidden="true" />
            </div>
            <h2 className="mt-5 text-lg font-semibold tracking-[-0.015em]">Vault fees</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              Management and performance fees are parameters of the vault system, not a frontend
              price plan. The active configuration is read from the network&apos;s FeeManager
              contract.
            </p>
            <div className="mt-5 rounded-lg border border-border/70 bg-muted/25 px-4 py-3">
              <p className="text-xs font-semibold tracking-[0.1em] text-muted-foreground uppercase">
                Contract caps
              </p>
              <p className="mt-1 font-numeric text-lg font-semibold">2.00% / 20.00%</p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Maximum management / performance fee basis points defined by the contract design
              </p>
            </div>
            <ul className="mt-6 space-y-2.5 text-sm text-muted-foreground">
              {[
                'Actual fee rates and recipient come from on-chain reads',
                'Fee configuration is shown in the vault workspace',
                'Performance fees relate to new highs, not gross gains',
                'No fee is hidden inside a fabricated APY figure',
              ].map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <Check className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                  {item}
                </li>
              ))}
            </ul>
          </div>

          <div className="flex flex-col rounded-2xl border border-border/80 bg-card p-6 sm:p-7">
            <div className="flex size-10 items-center justify-center rounded-lg border border-border bg-muted/40 text-foreground">
              <Coins className="size-4" aria-hidden="true" />
            </div>
            <h2 className="mt-5 text-lg font-semibold tracking-[-0.015em]">Network fees</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              Every classic payment or Soroban contract call consumes Stellar network resources.
              These fees go to the Stellar network, not to RehobothWealth.
            </p>
            <div className="mt-5 rounded-lg border border-border/70 bg-muted/25 px-4 py-3">
              <p className="text-xs font-semibold tracking-[0.1em] text-muted-foreground uppercase">
                Active network
              </p>
              <p className="mt-1 font-numeric text-lg font-semibold">{STELLAR_NETWORK.label}</p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {STELLAR_NETWORK.isTestNetwork
                  ? 'Testnet fees are nominal and test assets have no real-world value'
                  : 'Network fees are paid in XLM on Stellar mainnet'}
              </p>
            </div>
            <ul className="mt-6 space-y-2.5 text-sm text-muted-foreground">
              {[
                'Classic payments show the transaction fee before signing',
                'Soroban calls show the simulated resource fee before signing',
                'Failed wallet rejections cost nothing',
                'No fee is ever estimated with fabricated fiat values',
              ].map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <Check className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <Alert variant="info" className="mt-6">
          <ReceiptText aria-hidden="true" />
          <div className="space-y-1">
            <AlertTitle>Fee transparency depends on contract reads</AlertTitle>
            <AlertDescription>
              Fee values are only meaningful when the configured contract IDs for{' '}
              {STELLAR_NETWORK.label} are reachable. The vault workspace marks fee reads as
              unavailable when the contract cannot be queried; no fallback numbers are displayed.
            </AlertDescription>
          </div>
        </Alert>
      </MarketingSection>

      <MarketingSection className="border-y border-border/60 bg-card/30">
        <SectionHeading eyebrow="Common questions" title="Straight answers about cost and scope" />
        <div className="mt-8 max-w-3xl space-y-3">
          {FAQS.map((faq) => (
            <details
              key={faq.question}
              className="group rounded-xl border border-border/80 bg-background/70 px-5 py-4 open:bg-card"
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring/50 rounded-sm">
                <span>{faq.question}</span>
                <span
                  aria-hidden="true"
                  className="text-lg leading-none text-muted-foreground transition-transform group-open:rotate-45"
                >
                  +
                </span>
              </summary>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{faq.answer}</p>
            </details>
          ))}
        </div>
      </MarketingSection>

      <MarketingSection className="pt-0">
        <div className="rounded-2xl border border-border/80 bg-card p-6 sm:p-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="max-w-2xl">
              <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                <CircleAlert className="size-4 text-warning" aria-hidden="true" />
                Risk reminder
              </div>
              <h2 className="mt-2 text-xl font-semibold tracking-[-0.02em]">
                No fee structure removes investment or smart-contract risk.
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                Review the security disclosures before transacting. This application does not
                provide financial advice or guarantee returns.
              </p>
            </div>
            <Button variant="outline" asChild className="shrink-0">
              <Link href="/security">Read disclosures</Link>
            </Button>
          </div>
        </div>
      </MarketingSection>
    </>
  );
}
