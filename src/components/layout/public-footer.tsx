import { ArrowUpRight, ShieldCheck } from 'lucide-react';
import Link from 'next/link';
import { BrandLogo } from '@/components/brand/logo';
import { NetworkBadge } from '@/components/shared/network-badge';
import { SITE_CONFIG } from '@/config/site';

const PRODUCT_LINKS = [
  { href: '/features', label: 'Features' },
  { href: '/security', label: 'Security' },
  { href: '/pricing', label: 'Pricing' },
  { href: '/about', label: 'About' },
];

const APP_LINKS = [
  { href: '/connect-wallet', label: 'Connect wallet' },
  { href: '/dashboard', label: 'Dashboard' },
  { href: '/vaults', label: 'Vaults' },
  { href: '/analytics', label: 'Analytics' },
];

const REPO_LINKS = [
  { href: SITE_CONFIG.githubFrontend, label: 'Frontend repository' },
  { href: SITE_CONFIG.githubBackend, label: 'Backend repository' },
  { href: SITE_CONFIG.githubContracts, label: 'Smart contracts' },
];

export function PublicFooter() {
  const year = new Date().getFullYear();
  return (
    <footer className="border-t border-border/70 bg-card/40">
      <div className="mx-auto grid w-full max-w-7xl gap-10 px-5 py-12 sm:px-8 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div className="max-w-sm space-y-4">
          <BrandLogo />
          <p className="text-sm leading-relaxed text-muted-foreground">
            Non-custodial, AI-assisted wealth management built on Stellar and Soroban. Every
            financial action is shown clearly, checked against policy, and signed by you.
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <NetworkBadge />
            <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
              <ShieldCheck className="size-3.5 text-primary" aria-hidden="true" />
              Your keys never leave your wallet
            </span>
          </div>
        </div>
        <FooterColumn title="Product" links={PRODUCT_LINKS} />
        <FooterColumn title="Application" links={APP_LINKS} />
        <div className="space-y-3">
          <h2 className="text-xs font-semibold tracking-[0.12em] text-foreground uppercase">
            Repositories
          </h2>
          <ul className="space-y-2.5">
            {REPO_LINKS.map((link) => (
              <li key={link.href}>
                <a
                  href={link.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
                >
                  {link.label}
                  <ArrowUpRight className="size-3" aria-hidden="true" />
                </a>
              </li>
            ))}
          </ul>
          <p className="pt-1 text-xs leading-relaxed text-muted-foreground">
            Support:{' '}
            <a
              href={`mailto:${SITE_CONFIG.supportEmail}`}
              className="text-primary underline-offset-4 hover:underline"
            >
              {SITE_CONFIG.supportEmail}
            </a>
          </p>
        </div>
      </div>
      <div className="border-t border-border/60">
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-2 px-5 py-5 text-xs leading-relaxed text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <p>
            © {year} {SITE_CONFIG.name}. Non-custodial software — not investment advice.
          </p>
          <p className="max-w-xl sm:text-right">
            Digital assets and smart contracts involve risk, including loss of funds. Review
            disclosures on the{' '}
            <Link href="/security" className="text-foreground underline-offset-4 hover:underline">
              security page
            </Link>
            .
          </p>
        </div>
      </div>
    </footer>
  );
}

function FooterColumn({
  title,
  links,
}: {
  title: string;
  links: ReadonlyArray<{ href: string; label: string }>;
}) {
  return (
    <div className="space-y-3">
      <h2 className="text-xs font-semibold tracking-[0.12em] text-foreground uppercase">{title}</h2>
      <ul className="space-y-2.5">
        {links.map((link) => (
          <li key={link.href}>
            <Link
              href={link.href}
              className="text-sm text-muted-foreground transition-colors hover:text-foreground"
            >
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
