import { Badge, type BadgeProps } from '@/components/ui/badge';

type BadgeVariant = NonNullable<BadgeProps['variant']>;

const STATUS_META: Record<string, { label: string; variant: BadgeVariant }> = {
  PENDING: { label: 'Pending', variant: 'warning' },
  AUTHORIZED: { label: 'Authorized', variant: 'info' },
  SUBMITTED: { label: 'Submitted', variant: 'info' },
  CONFIRMED: { label: 'Confirmed', variant: 'success' },
  FAILED: { label: 'Failed', variant: 'destructive' },
  CANCELLED: { label: 'Cancelled', variant: 'muted' },
  SENT: { label: 'Sent', variant: 'info' },
  READ: { label: 'Read', variant: 'secondary' },
  ACTIVE: { label: 'Active', variant: 'success' },
  PAUSED: { label: 'Paused', variant: 'warning' },
  CLOSED: { label: 'Closed', variant: 'muted' },
  ARCHIVED: { label: 'Archived', variant: 'muted' },
  DRAFT: { label: 'Draft', variant: 'outline' },
  ALLOW: { label: 'Allowed', variant: 'success' },
  DENY: { label: 'Denied', variant: 'destructive' },
  SUSPENDED: { label: 'Suspended', variant: 'destructive' },
};

export function statusLabel(status: string): string {
  return STATUS_META[status]?.label ?? status.replaceAll('_', ' ').toLowerCase();
}

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  const meta = STATUS_META[status] ?? { label: statusLabel(status), variant: 'secondary' as const };
  return (
    <Badge variant={meta.variant} className={className}>
      <span className="size-1.5 rounded-full bg-current opacity-80" aria-hidden="true" />
      {meta.label}
    </Badge>
  );
}
