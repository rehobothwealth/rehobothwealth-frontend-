'use client';

import { ArrowUpRight, Menu } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { BrandLogo } from '@/components/brand/logo';
import { ThemeToggle } from '@/components/shared/theme-toggle';
import { Button } from '@/components/ui/button';
import { Sheet, SheetClose, SheetContent, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { PUBLIC_NAV_ITEMS, SITE_CONFIG } from '@/config/site';
import { cn } from '@/lib/utilities/utils';

export function PublicHeader() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  function isActive(href: string): boolean {
    if (href === '/') {
      return pathname === '/';
    }
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/85 backdrop-blur-xl">
      <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between gap-4 px-5 sm:px-8">
        <BrandLogo />
        <nav aria-label="Primary" className="hidden items-center gap-1 md:flex">
          {PUBLIC_NAV_ITEMS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive(item.href) ? 'page' : undefined}
              className={cn(
                'rounded-md px-3 py-2 text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring/50',
                isActive(item.href)
                  ? 'bg-accent/70 text-foreground'
                  : 'text-muted-foreground hover:bg-accent/45 hover:text-foreground',
              )}
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-1.5 sm:gap-2">
          <ThemeToggle />
          <Button variant="ghost" size="sm" asChild className="hidden sm:inline-flex">
            <a href={SITE_CONFIG.githubFrontend} target="_blank" rel="noopener noreferrer">
              GitHub
              <ArrowUpRight className="size-3.5" aria-hidden="true" />
            </a>
          </Button>
          <Button size="sm" asChild className="hidden sm:inline-flex">
            <Link href="/connect-wallet">Connect wallet</Link>
          </Button>
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild>
              <Button variant="outline" size="iconSm" className="md:hidden" aria-label="Open menu">
                <Menu className="size-4" aria-hidden="true" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="p-6">
              <SheetTitle className="sr-only">Navigation menu</SheetTitle>
              <BrandLogo />
              <nav aria-label="Mobile" className="mt-8 flex flex-col gap-1">
                {PUBLIC_NAV_ITEMS.map((item) => (
                  <SheetClose asChild key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={isActive(item.href) ? 'page' : undefined}
                      className={cn(
                        'rounded-lg px-3 py-2.5 text-[0.9375rem] font-medium transition-colors',
                        isActive(item.href)
                          ? 'bg-accent text-foreground'
                          : 'text-muted-foreground hover:bg-accent/50 hover:text-foreground',
                      )}
                    >
                      {item.label}
                    </Link>
                  </SheetClose>
                ))}
              </nav>
              <div className="mt-8 flex flex-col gap-2 border-t border-border pt-6">
                <SheetClose asChild>
                  <Button asChild className="w-full">
                    <Link href="/connect-wallet">Connect wallet</Link>
                  </Button>
                </SheetClose>
                <SheetClose asChild>
                  <Button variant="outline" asChild className="w-full">
                    <Link href="/dashboard">Open dashboard</Link>
                  </Button>
                </SheetClose>
                <a
                  href={SITE_CONFIG.githubFrontend}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2 inline-flex items-center justify-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
                >
                  View GitHub repository
                  <ArrowUpRight className="size-3.5" aria-hidden="true" />
                </a>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
