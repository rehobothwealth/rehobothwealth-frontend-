export const SITE_CONFIG = {
  name: 'RehobothWealth',
  shortName: 'Rehoboth',
  description:
    'AI-assisted, non-custodial wealth management on Stellar. Explore transparent Soroban vaults, monitor real portfolio activity, and authorize every transaction yourself.',
  url: process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3001',
  githubOrg: 'https://github.com/rehobothwealth',
  githubFrontend: 'https://github.com/rehobothwealth/rehobothwealth-frontend-',
  githubBackend: 'https://github.com/rehobothwealth/rehobothwealth-backend-',
  githubContracts: 'https://github.com/rehobothwealth/rehobothwealth-smartcontract',
  supportEmail: 'support@rehobothwealth.example',
} as const;

export const DASHBOARD_NAV_ITEMS = [
  { href: '/dashboard', label: 'Overview', icon: 'layout-dashboard' },
  { href: '/portfolio', label: 'Portfolio', icon: 'pie-chart' },
  { href: '/assets', label: 'Assets', icon: 'coins' },
  { href: '/vaults', label: 'Vaults', icon: 'vault' },
  { href: '/strategies', label: 'Strategies', icon: 'route' },
  { href: '/transactions', label: 'Transactions', icon: 'arrow-left-right' },
  { href: '/analytics', label: 'Analytics', icon: 'bar-chart-3' },
  { href: '/ai-assistant', label: 'AI Assistant', icon: 'sparkles' },
  { href: '/notifications', label: 'Notifications', icon: 'bell' },
  { href: '/settings', label: 'Settings', icon: 'settings' },
] as const;

export const PUBLIC_NAV_ITEMS = [
  { href: '/', label: 'Home' },
  { href: '/about', label: 'About' },
  { href: '/features', label: 'Features' },
  { href: '/security', label: 'Security' },
  { href: '/pricing', label: 'Pricing' },
] as const;
