import { FlaskConical, Globe2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { STELLAR_NETWORK } from '@/config/stellar';
import { cn } from '@/lib/utilities/utils';

export function NetworkBadge({ className }: { className?: string }) {
  const isTest = STELLAR_NETWORK.isTestNetwork;
  return (
    <Badge variant={isTest ? 'warning' : 'success'} className={className}>
      {isTest ? <FlaskConical aria-hidden="true" /> : <Globe2 aria-hidden="true" />}
      {STELLAR_NETWORK.label}
    </Badge>
  );
}

export function NetworkNotice({ className }: { className?: string }) {
  if (!STELLAR_NETWORK.isTestNetwork) {
    return null;
  }
  return (
    <div
      className={cn(
        'flex items-start gap-2.5 rounded-lg border border-warning/30 bg-warning/8 px-3.5 py-2.5 text-xs leading-relaxed text-foreground',
        className,
      )}
    >
      <FlaskConical className="mt-0.5 size-3.5 shrink-0 text-warning" aria-hidden="true" />
      <p>
        <span className="font-medium">Active network: {STELLAR_NETWORK.label}.</span> Testnet assets
        and transactions have no real-world value. On-chain actions use the configured deployment
        for this network only.
      </p>
    </div>
  );
}
