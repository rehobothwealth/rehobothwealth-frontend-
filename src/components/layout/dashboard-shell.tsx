'use client';

import { useQueryClient } from '@tanstack/react-query';
import {
  Bell,
  ChevronsLeft,
  ChevronsRight,
  FlaskConical,
  LogOut,
  Menu,
  Settings,
  ShieldCheck,
  TriangleAlert,
  Wallet,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';
import { BrandLogo, BrandMark } from '@/components/brand/logo';
import { DashboardNavLinks, isNavItemActive } from '@/components/navigation/dashboard-nav';
import { AddressChip } from '@/components/shared/address-chip';
import { NetworkBadge } from '@/components/shared/network-badge';
import { ThemeToggle } from '@/components/shared/theme-toggle';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Sheet, SheetClose, SheetContent, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { DASHBOARD_NAV_ITEMS } from '@/config/site';
import { STELLAR_NETWORK } from '@/config/stellar';
import { useAuth } from '@/features/authentication/auth-gate';
import { disconnectFreighterWallet, syncFreighterWallet } from '@/features/wallet/wallet-service';
import { authApi } from '@/lib/api/endpoints';
import { getInitials } from '@/lib/utilities/utils';
import { useMounted } from '@/hooks/use-mounted';
import { useUiStore } from '@/stores/ui-store';
import { useWalletStore } from '@/stores/wallet-store';

export function DashboardShell({ children }: { children: ReactNode }) {
  const { session } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const queryClient = useQueryClient();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const hydrated = useMounted();

  const sidebarCollapsed = useUiStore((state) => state.sidebarCollapsed);
  const toggleSidebar = useUiStore((state) => state.toggleSidebar);
  const walletStatus = useWalletStore((state) => state.status);
  const walletAddress = useWalletStore((state) => state.address);

  useEffect(() => {
    let active = true;
    void syncFreighterWallet().then(() => {
      if (!active) {
        return;
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const collapsed = hydrated && sidebarCollapsed;
  const user = session.user;
  const displayName = user?.displayName ?? user?.email ?? 'Wallet account';
  const shownAddress =
    walletStatus === 'connected' && walletAddress
      ? walletAddress
      : (session.wallet?.address ?? null);
  const currentItem =
    DASHBOARD_NAV_ITEMS.find((item) => isNavItemActive(pathname, item.href)) ??
    DASHBOARD_NAV_ITEMS[0];

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await authApi.logout();
    } catch {
      // Local session cleanup must still occur if the backend is unreachable.
    } finally {
      disconnectFreighterWallet();
      queryClient.clear();
      router.replace('/');
      setSigningOut(false);
    }
  }

  return (
    <div className="flex min-h-dvh bg-background">
      <aside
        className={
          collapsed
            ? 'fixed inset-y-0 left-0 z-30 hidden w-[4.75rem] flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground transition-[width] duration-200 lg:flex'
            : 'fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground transition-[width] duration-200 lg:flex'
        }
        aria-label="Sidebar"
      >
        <div
          className={
            collapsed
              ? 'flex h-16 items-center justify-center border-b border-sidebar-border px-2'
              : 'flex h-16 items-center border-b border-sidebar-border px-5'
          }
        >
          {collapsed ? (
            <Link
              href="/dashboard"
              aria-label="RehobothWealth dashboard"
              className="rounded-md outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring/60"
            >
              <BrandMark className="size-8" />
            </Link>
          ) : (
            <BrandLogo
              href="/dashboard"
              wordmarkClassName="text-sidebar-foreground"
              accentClassName="text-sidebar-primary"
            />
          )}
        </div>
        <div className="scrollbar-thin flex-1 overflow-y-auto px-3 py-4">
          <DashboardNavLinks collapsed={collapsed} />
        </div>
        <div className="space-y-3 border-t border-sidebar-border p-3">
          {STELLAR_NETWORK.isTestNetwork ? (
            collapsed ? (
              <div
                className="flex justify-center py-1 text-warning"
                title={`${STELLAR_NETWORK.label} — test assets have no real-world value`}
              >
                <FlaskConical className="size-4" aria-hidden="true" />
              </div>
            ) : (
              <div className="rounded-lg border border-warning/25 bg-warning/10 px-3 py-2.5 text-[0.6875rem] leading-relaxed text-sidebar-foreground">
                <div className="flex items-center gap-1.5 font-semibold text-warning">
                  <FlaskConical className="size-3.5" aria-hidden="true" />
                  {STELLAR_NETWORK.label}
                </div>
                <p className="mt-1 text-sidebar-muted">Test assets have no real-world value.</p>
              </div>
            )
          ) : null}
          <button
            type="button"
            onClick={toggleSidebar}
            className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-sidebar-muted transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2 focus-visible:ring-sidebar-ring/60 focus-visible:outline-none"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? (
              <ChevronsRight className="mx-auto size-4" aria-hidden="true" />
            ) : (
              <>
                <ChevronsLeft className="size-4" aria-hidden="true" />
                Collapse sidebar
              </>
            )}
          </button>
        </div>
      </aside>

      <div
        className={
          collapsed
            ? 'flex min-h-dvh min-w-0 flex-1 flex-col transition-[padding] duration-200 lg:pl-[4.75rem]'
            : 'flex min-h-dvh min-w-0 flex-1 flex-col transition-[padding] duration-200 lg:pl-64'
        }
      >
        <header className="sticky top-0 z-20 border-b border-border/70 bg-background/85 backdrop-blur-xl">
          <div className="flex h-16 items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-2.5">
              <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
                <SheetTrigger asChild>
                  <Button
                    variant="outline"
                    size="iconSm"
                    className="lg:hidden"
                    aria-label="Open navigation menu"
                  >
                    <Menu className="size-4" aria-hidden="true" />
                  </Button>
                </SheetTrigger>
                <SheetContent
                  side="left"
                  className="border-sidebar-border bg-sidebar p-0 text-sidebar-foreground"
                >
                  <SheetTitle className="sr-only">Dashboard navigation</SheetTitle>
                  <div className="flex h-16 items-center border-b border-sidebar-border px-5">
                    <BrandLogo
                      href="/dashboard"
                      wordmarkClassName="text-sidebar-foreground"
                      accentClassName="text-sidebar-primary"
                    />
                  </div>
                  <div className="scrollbar-thin flex-1 overflow-y-auto px-3 py-4">
                    <DashboardNavLinks onNavigate={() => setMobileOpen(false)} />
                  </div>
                  <div className="space-y-2 border-t border-sidebar-border p-4">
                    <div className="rounded-lg border border-sidebar-border bg-sidebar-accent/50 px-3 py-2.5 text-xs">
                      <p className="font-medium text-sidebar-accent-foreground">{displayName}</p>
                      {shownAddress ? (
                        <p className="mt-0.5 font-mono text-[0.625rem] text-sidebar-muted">
                          {shownAddress.slice(0, 6)}…{shownAddress.slice(-4)}
                        </p>
                      ) : null}
                    </div>
                    <SheetClose asChild>
                      <Button variant="outline" asChild className="w-full">
                        <Link href="/settings">
                          <Settings className="size-4" aria-hidden="true" />
                          Settings
                        </Link>
                      </Button>
                    </SheetClose>
                    <Button
                      variant="ghost"
                      className="w-full text-sidebar-muted hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                      onClick={() => void handleSignOut()}
                      loading={signingOut}
                    >
                      <LogOut className="size-4" aria-hidden="true" />
                      Sign out
                    </Button>
                  </div>
                </SheetContent>
              </Sheet>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold tracking-[-0.01em]">
                  {currentItem?.label ?? 'Dashboard'}
                </p>
                <p className="hidden text-[0.6875rem] text-muted-foreground sm:block">
                  {STELLAR_NETWORK.label}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5 sm:gap-2">
              <NetworkBadge className="hidden md:inline-flex" />
              {walletStatus === 'network_mismatch' ? (
                <Button variant="outline" size="sm" asChild className="hidden sm:inline-flex">
                  <Link href="/connect-wallet">
                    <TriangleAlert className="size-3.5 text-warning" aria-hidden="true" />
                    Wrong wallet network
                  </Link>
                </Button>
              ) : shownAddress ? (
                <AddressChip
                  address={shownAddress}
                  chars={[4, 4]}
                  className="hidden bg-background/70 sm:inline-flex"
                />
              ) : (
                <Button variant="outline" size="sm" asChild className="hidden sm:inline-flex">
                  <Link href="/connect-wallet">
                    <Wallet className="size-3.5" aria-hidden="true" />
                    Connect wallet
                  </Link>
                </Button>
              )}
              <Button variant="ghost" size="iconSm" asChild>
                <Link href="/notifications" aria-label="Notifications">
                  <Bell className="size-4" aria-hidden="true" />
                </Link>
              </Button>
              <ThemeToggle />
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    className="flex size-8 items-center justify-center rounded-full border border-border bg-accent/70 text-xs font-semibold text-accent-foreground transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none"
                    aria-label="Open account menu"
                  >
                    {getInitials(user?.displayName ?? user?.email)}
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent>
                  <DropdownMenuLabel>
                    <span className="block truncate text-sm font-medium text-foreground">
                      {displayName}
                    </span>
                    {user?.email ? (
                      <span className="mt-0.5 block truncate text-xs font-normal text-muted-foreground">
                        {user.email}
                      </span>
                    ) : (
                      <span className="mt-0.5 block text-xs font-normal text-muted-foreground">
                        Wallet-only account
                      </span>
                    )}
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                    <Link href="/settings">
                      <Settings aria-hidden="true" />
                      Settings
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/connect-wallet">
                      <Wallet aria-hidden="true" />
                      Wallet &amp; network
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/security">
                      <ShieldCheck aria-hidden="true" />
                      Security model
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onSelect={() => void handleSignOut()}
                    className="text-destructive focus:bg-destructive/10 focus:text-destructive"
                  >
                    <LogOut aria-hidden="true" />
                    {signingOut ? 'Signing out…' : 'Sign out'}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </header>

        {STELLAR_NETWORK.isTestNetwork ? (
          <div className="flex items-center justify-center gap-2 border-b border-warning/25 bg-warning/8 px-4 py-2 text-center text-[0.6875rem] leading-relaxed text-foreground sm:text-xs">
            <FlaskConical className="size-3.5 shrink-0 text-warning" aria-hidden="true" />
            <span>
              Connected to <span className="font-semibold">{STELLAR_NETWORK.label}</span>. Testnet
              assets and transactions have no real-world value.
            </span>
          </div>
        ) : null}

        <main id="main-content" className="flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <div className="mx-auto w-full max-w-[88rem]">{children}</div>
        </main>
      </div>
    </div>
  );
}
