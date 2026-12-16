import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { BrandLogo } from '@/components/brand/logo';
import { NetworkBadge } from '@/components/shared/network-badge';
import { ThemeToggle } from '@/components/shared/theme-toggle';
import { Button } from '@/components/ui/button';

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="bg-hero-glow flex min-h-dvh flex-col bg-background">
      <header className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between gap-4 px-5 sm:px-8">
        <BrandLogo />
        <div className="flex items-center gap-1.5">
          <ThemeToggle />
          <Button variant="ghost" size="sm" asChild>
            <Link href="/">
              <ArrowLeft className="size-3.5" aria-hidden="true" />
              Back home
            </Link>
          </Button>
        </div>
      </header>
      <main
        id="main-content"
        className="flex flex-1 items-start justify-center px-4 py-8 sm:items-center sm:px-8 sm:py-12"
      >
        {children}
      </main>
      <footer className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-2 px-5 py-5 text-xs text-muted-foreground sm:px-8">
        <span>Non-custodial access. Your secret key and recovery phrase are never requested.</span>
        <NetworkBadge />
      </footer>
    </div>
  );
}
