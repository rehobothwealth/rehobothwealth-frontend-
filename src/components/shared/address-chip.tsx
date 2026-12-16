import { ExternalLink } from 'lucide-react';
import { CopyButton } from '@/components/shared/copy-button';
import { cn, truncateMiddle } from '@/lib/utilities/utils';

interface AddressChipProps {
  address: string;
  chars?: [number, number];
  href?: string;
  className?: string;
  copyable?: boolean;
  mono?: boolean;
}

export function AddressChip({
  address,
  chars = [6, 4],
  href,
  className,
  copyable = true,
  mono = true,
}: AddressChipProps) {
  return (
    <span
      className={cn(
        'inline-flex max-w-full items-center gap-1 rounded-md border border-border/70 bg-muted/35 py-1 pr-1 pl-2 text-xs text-foreground',
        className,
      )}
      title={address}
    >
      <span className={cn('truncate', mono && 'font-mono tracking-tight')}>
        {truncateMiddle(address, chars[0], chars[1])}
      </span>
      {copyable ? <CopyButton value={address} label="Copy address" className="size-5" /> : null}
      {href ? (
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex size-5 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none"
          aria-label="View address in Stellar explorer"
        >
          <ExternalLink className="size-3" aria-hidden="true" />
        </a>
      ) : null}
    </span>
  );
}
