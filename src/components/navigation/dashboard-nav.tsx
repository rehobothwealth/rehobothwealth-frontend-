'use client';

import {
  ArrowLeftRight,
  BarChart3,
  Bell,
  Coins,
  LayoutDashboard,
  PieChart,
  Route,
  Settings,
  Sparkles,
  Vault,
  type LucideIcon,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { DASHBOARD_NAV_ITEMS } from '@/config/site';
import { cn } from '@/lib/utilities/utils';

const ICONS: Record<string, LucideIcon> = {
  'layout-dashboard': LayoutDashboard,
  'pie-chart': PieChart,
  coins: Coins,
  vault: Vault,
  route: Route,
  'arrow-left-right': ArrowLeftRight,
  'bar-chart-3': BarChart3,
  sparkles: Sparkles,
  bell: Bell,
  settings: Settings,
};

export function isNavItemActive(pathname: string, href: string): boolean {
  if (href === '/dashboard') {
    return pathname === '/dashboard';
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function DashboardNavLinks({
  collapsed = false,
  onNavigate,
}: {
  collapsed?: boolean;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  return (
    <nav aria-label="Dashboard" className="flex flex-col gap-1">
      {DASHBOARD_NAV_ITEMS.map((item) => {
        const Icon = ICONS[item.icon] ?? LayoutDashboard;
        const active = isNavItemActive(pathname, item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            aria-current={active ? 'page' : undefined}
            aria-label={collapsed ? item.label : undefined}
            title={collapsed ? item.label : undefined}
            className={cn(
              'group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring/60',
              collapsed && 'justify-center px-0',
              active
                ? 'bg-sidebar-accent text-sidebar-accent-foreground shadow-[inset_2px_0_0_var(--sidebar-primary)]'
                : 'text-sidebar-muted hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground',
            )}
          >
            <Icon
              className={cn(
                'size-[1.125rem] shrink-0 transition-colors',
                active
                  ? 'text-sidebar-primary'
                  : 'text-sidebar-muted group-hover:text-sidebar-accent-foreground',
              )}
              aria-hidden="true"
            />
            <span className={cn('truncate', collapsed && 'sr-only')}>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
