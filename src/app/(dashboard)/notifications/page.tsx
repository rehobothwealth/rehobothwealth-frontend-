'use client';

import {
  Check,
  CheckCheck,
  CircleAlert,
  Clock,
  Inbox,
  Mail,
  RefreshCw,
  Search,
} from 'lucide-react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { EmptyState } from '@/components/shared/empty-state';
import { ErrorState } from '@/components/shared/error-state';
import { LimitationsAlert } from '@/components/shared/limitations-alert';
import { Spinner } from '@/components/shared/loading';
import { MetricCard } from '@/components/shared/metric-card';
import { PageHeader } from '@/components/shared/page-header';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { ApiClientError } from '@/lib/api/client';
import { notificationsApi } from '@/lib/api/endpoints';
import { formatDateTime, formatRelativeTime } from '@/lib/formatting/date';
import { NOTIFICATION_STATUS_LABELS } from '@/lib/formatting/labels';
import { queryKeys } from '@/lib/query/keys';
import type { NotificationRecord, NotificationStatus } from '@/types/api';
import { cn, getErrorMessage } from '@/lib/utilities/utils';

const ALL_VALUE = 'all';
const STATUSES: NotificationStatus[] = ['PENDING', 'SENT', 'READ', 'FAILED'];

function statusVariant(status: NotificationStatus) {
  switch (status) {
    case 'SENT':
      return 'info' as const;
    case 'PENDING':
      return 'warning' as const;
    case 'READ':
      return 'muted' as const;
    case 'FAILED':
      return 'destructive' as const;
  }
}

function NotificationRow({
  notification,
  onOpen,
  onMarkRead,
  marking,
}: {
  notification: NotificationRecord;
  onOpen: () => void;
  onMarkRead: () => void;
  marking: boolean;
}) {
  const unread = notification.status === 'SENT';
  return (
    <article
      className={cn(
        'rounded-xl border bg-card p-4 transition-colors',
        unread ? 'border-primary/35 bg-primary/[0.03]' : 'border-border/70',
      )}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={statusVariant(notification.status)}>
              {NOTIFICATION_STATUS_LABELS[notification.status] ?? notification.status}
            </Badge>
            <Badge variant="outline" className="font-mono text-[0.625rem]">
              {notification.type}
            </Badge>
            <span
              className="text-[0.6875rem] text-muted-foreground"
              title={formatDateTime(notification.createdAt)}
            >
              {formatRelativeTime(notification.createdAt)}
            </span>
          </div>
          <h3
            className={cn(
              'text-sm leading-snug text-foreground',
              unread ? 'font-semibold' : 'font-medium',
            )}
          >
            {notification.title}
          </h3>
          <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">
            {notification.body}
          </p>
          {notification.status === 'FAILED' && notification.lastDeliveryError ? (
            <p className="text-xs text-destructive">
              Last delivery error: {notification.lastDeliveryError}
            </p>
          ) : null}
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2 sm:flex-col sm:items-end">
          <Button variant="outline" size="sm" onClick={onOpen}>
            View
          </Button>
          {unread ? (
            <Button size="sm" variant="secondary" onClick={onMarkRead} loading={marking}>
              {!marking ? <Check className="size-3.5" aria-hidden="true" /> : null}
              Mark read
            </Button>
          ) : null}
        </div>
      </div>
    </article>
  );
}

function NotificationDetailsDialog({
  notification,
  open,
  onOpenChange,
  onMarkRead,
  marking,
}: {
  notification: NotificationRecord;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onMarkRead: () => void;
  marking: boolean;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="pr-8 text-base leading-snug">{notification.title}</DialogTitle>
          <DialogDescription className="flex flex-wrap items-center gap-2 pt-1">
            <Badge variant={statusVariant(notification.status)}>
              {NOTIFICATION_STATUS_LABELS[notification.status] ?? notification.status}
            </Badge>
            <Badge variant="outline" className="font-mono text-[0.625rem]">
              {notification.type}
            </Badge>
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 text-sm">
          <p className="text-sm leading-relaxed whitespace-pre-wrap text-foreground/90">
            {notification.body}
          </p>
          {notification.status === 'FAILED' && notification.lastDeliveryError ? (
            <Alert variant="destructive">
              <CircleAlert aria-hidden="true" />
              <div className="space-y-1">
                <AlertTitle>Delivery failed</AlertTitle>
                <AlertDescription>{notification.lastDeliveryError}</AlertDescription>
              </div>
            </Alert>
          ) : null}
          {notification.status === 'PENDING' ? (
            <Alert variant="warning">
              <Clock aria-hidden="true" />
              <div className="space-y-1">
                <AlertTitle>Queued for delivery</AlertTitle>
                <AlertDescription>
                  This notification has not been delivered yet, so it cannot be marked as read. The
                  backend only allows SENT notifications to transition to READ.
                </AlertDescription>
              </div>
            </Alert>
          ) : null}
          <dl className="grid gap-3 rounded-lg border border-border/70 bg-background/40 p-3.5 text-xs sm:grid-cols-2">
            <div>
              <dt className="text-[0.625rem] font-medium tracking-wide text-muted-foreground uppercase">
                Notification ID
              </dt>
              <dd className="mt-0.5 font-mono break-all text-foreground/90">{notification.id}</dd>
            </div>
            <div>
              <dt className="text-[0.625rem] font-medium tracking-wide text-muted-foreground uppercase">
                Delivery attempts
              </dt>
              <dd className="mt-0.5 font-numeric text-foreground/90">
                {notification.deliveryAttempts}
              </dd>
            </div>
            <div>
              <dt className="text-[0.625rem] font-medium tracking-wide text-muted-foreground uppercase">
                Created
              </dt>
              <dd className="mt-0.5 font-numeric text-foreground/90">
                {formatDateTime(notification.createdAt)}
              </dd>
            </div>
            <div>
              <dt className="text-[0.625rem] font-medium tracking-wide text-muted-foreground uppercase">
                Delivered
              </dt>
              <dd className="mt-0.5 font-numeric text-foreground/90">
                {notification.deliveredAt
                  ? formatDateTime(notification.deliveredAt)
                  : 'Not delivered'}
              </dd>
            </div>
            <div>
              <dt className="text-[0.625rem] font-medium tracking-wide text-muted-foreground uppercase">
                Read
              </dt>
              <dd className="mt-0.5 font-numeric text-foreground/90">
                {notification.readAt ? formatDateTime(notification.readAt) : 'Not read'}
              </dd>
            </div>
            <div>
              <dt className="text-[0.625rem] font-medium tracking-wide text-muted-foreground uppercase">
                Dedupe key
              </dt>
              <dd className="mt-0.5 font-mono break-all text-foreground/90">
                {notification.dedupeKey ?? 'None'}
              </dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-[0.625rem] font-medium tracking-wide text-muted-foreground uppercase">
                Metadata
              </dt>
              <dd className="mt-1">
                {notification.metadata ? (
                  <pre className="max-h-48 overflow-auto rounded-md border border-border/70 bg-background p-2.5 font-mono text-[0.6875rem] leading-relaxed whitespace-pre-wrap text-muted-foreground">
                    {JSON.stringify(notification.metadata, null, 2)}
                  </pre>
                ) : (
                  <span className="text-muted-foreground">No metadata recorded.</span>
                )}
              </dd>
            </div>
          </dl>
        </div>
        <div className="flex flex-wrap justify-end gap-2">
          {notification.status === 'SENT' ? (
            <Button size="sm" onClick={onMarkRead} loading={marking}>
              {!marking ? <CheckCheck className="size-3.5" aria-hidden="true" /> : null}
              Mark as read
            </Button>
          ) : null}
          <Button variant="outline" size="sm" onClick={() => onOpenChange(false)}>
            Close
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default function NotificationsPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState(ALL_VALUE);
  const [typeFilter, setTypeFilter] = useState(ALL_VALUE);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const notificationsQuery = useQuery({
    queryKey: queryKeys.notifications,
    queryFn: ({ signal }) => notificationsApi.list(signal),
  });

  const markReadMutation = useMutation({
    mutationFn: (id: string) => notificationsApi.markRead(id),
    onSuccess: (updated) => {
      queryClient.setQueryData(queryKeys.notification(updated.id), updated);
      void queryClient.invalidateQueries({ queryKey: queryKeys.notifications });
      toast.success('Notification marked as read.');
    },
    onError: (error) => {
      if (error instanceof ApiClientError && error.status === 409) {
        toast.error(
          'Only delivered, unread notifications can be marked as read. The list has been refreshed to show its latest state.',
        );
        void queryClient.invalidateQueries({ queryKey: queryKeys.notifications });
        return;
      }
      toast.error(getErrorMessage(error, 'Could not mark the notification as read.'));
    },
  });

  const notifications = useMemo(
    () =>
      [...(notificationsQuery.data ?? [])].sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      ),
    [notificationsQuery.data],
  );

  const types = useMemo(() => {
    const values = new Set<string>();
    for (const notification of notifications) {
      values.add(notification.type);
    }
    return Array.from(values).sort((a, b) => a.localeCompare(b));
  }, [notifications]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return notifications.filter((notification) => {
      if (statusFilter !== ALL_VALUE && notification.status !== statusFilter) {
        return false;
      }
      if (typeFilter !== ALL_VALUE && notification.type !== typeFilter) {
        return false;
      }
      if (!query) {
        return true;
      }
      return [notification.title, notification.body, notification.type, notification.id]
        .join(' ')
        .toLowerCase()
        .includes(query);
    });
  }, [notifications, search, statusFilter, typeFilter]);

  const counts = useMemo(() => {
    const result: Record<string, number> = { PENDING: 0, SENT: 0, READ: 0, FAILED: 0 };
    for (const notification of notifications) {
      result[notification.status] = (result[notification.status] ?? 0) + 1;
    }
    return result;
  }, [notifications]);

  const filtersActive =
    search.trim() !== '' || statusFilter !== ALL_VALUE || typeFilter !== ALL_VALUE;
  const clearFilters = () => {
    setSearch('');
    setStatusFilter(ALL_VALUE);
    setTypeFilter(ALL_VALUE);
  };

  const selected = selectedId
    ? (notifications.find((item) => item.id === selectedId) ?? null)
    : null;
  const refreshing = notificationsQuery.isFetching && !notificationsQuery.isPending;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Notifications"
        title="Notification inbox"
        description="Delivery records created by the backend for your account. Unread means status SENT; queued notifications have not been delivered yet."
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={() => void notificationsQuery.refetch()}
            loading={refreshing}
          >
            {!refreshing ? <RefreshCw className="size-3.5" aria-hidden="true" /> : null}
            Refresh
          </Button>
        }
      />

      <Alert variant="info">
        <Mail aria-hidden="true" />
        <div className="space-y-1">
          <AlertTitle>How notifications work here</AlertTitle>
          <AlertDescription>
            The backend stores notification records with delivery status. Only notifications in
            status SENT can be marked READ; queued (PENDING) and failed (FAILED) notifications
            cannot be marked read. Notification delivery channels, email/push preferences, and
            subscription settings are not implemented in the backend, so they cannot be configured
            in this app.
          </AlertDescription>
        </div>
      </Alert>

      {notificationsQuery.isPending && !notificationsQuery.data ? (
        <div className="py-10">
          <Spinner label="Loading notifications…" />
        </div>
      ) : notificationsQuery.isError && !notificationsQuery.data ? (
        <ErrorState
          title="Could not load notifications"
          error={notificationsQuery.error}
          onRetry={() => void notificationsQuery.refetch()}
          retrying={notificationsQuery.isFetching}
        />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <MetricCard
              label="Unread"
              value={String(counts.SENT ?? 0)}
              hint="Delivered and not yet read"
              icon={Inbox}
            />
            <MetricCard
              label="Total notifications"
              value={String(notifications.length)}
              hint="All records returned by the backend"
              icon={Mail}
            />
            <MetricCard
              label="Queued"
              value={String(counts.PENDING ?? 0)}
              hint="Not yet delivered; cannot be marked read"
              icon={Clock}
            />
            <MetricCard
              label="Delivery failed"
              value={String(counts.FAILED ?? 0)}
              hint="Backend could not deliver these notifications"
              icon={CircleAlert}
            />
          </div>

          {notifications.length === 0 ? (
            <EmptyState
              icon={Inbox}
              title="No notifications yet"
              description="Notifications created by the backend for your account will appear here. No notification records exist right now."
            />
          ) : (
            <>
              <div className="flex flex-col gap-2 rounded-xl border border-border/70 bg-card p-3 sm:flex-row sm:items-center">
                <div className="relative min-w-0 flex-1">
                  <Search
                    className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <Input
                    aria-label="Search notifications"
                    placeholder="Search title, body, type, or ID"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    className="pl-9"
                  />
                </div>
                <div className="flex flex-wrap gap-2">
                  <Select value={statusFilter} onValueChange={setStatusFilter}>
                    <SelectTrigger className="w-[9.5rem]" aria-label="Filter by status">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={ALL_VALUE}>All statuses</SelectItem>
                      {STATUSES.map((status) => (
                        <SelectItem key={status} value={status}>
                          {NOTIFICATION_STATUS_LABELS[status] ?? status}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Select value={typeFilter} onValueChange={setTypeFilter}>
                    <SelectTrigger className="w-[9.5rem]" aria-label="Filter by notification type">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={ALL_VALUE}>All types</SelectItem>
                      {types.map((type) => (
                        <SelectItem key={type} value={type}>
                          {type}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {filtersActive ? (
                    <Button variant="ghost" size="sm" onClick={clearFilters}>
                      Clear filters
                    </Button>
                  ) : null}
                </div>
              </div>

              {filtered.length === 0 ? (
                <EmptyState
                  compact
                  icon={Search}
                  title="No notifications match these filters"
                  description="Adjust the search or filters to see notification records."
                  action={
                    <Button size="sm" variant="outline" onClick={clearFilters}>
                      Clear filters
                    </Button>
                  }
                />
              ) : (
                <>
                  <p className="text-xs text-muted-foreground">
                    Showing {filtered.length} of {notifications.length} notification
                    {notifications.length === 1 ? '' : 's'}
                  </p>
                  <div className="space-y-3">
                    {filtered.map((notification) => (
                      <NotificationRow
                        key={notification.id}
                        notification={notification}
                        onOpen={() => setSelectedId(notification.id)}
                        onMarkRead={() => markReadMutation.mutate(notification.id)}
                        marking={
                          markReadMutation.isPending &&
                          markReadMutation.variables === notification.id
                        }
                      />
                    ))}
                  </div>
                </>
              )}
            </>
          )}
        </>
      )}

      {selected ? (
        <NotificationDetailsDialog
          notification={selected}
          open={selectedId !== null}
          onOpenChange={(open) => {
            if (!open) {
              setSelectedId(null);
            }
          }}
          onMarkRead={() => markReadMutation.mutate(selected.id)}
          marking={markReadMutation.isPending && markReadMutation.variables === selected.id}
        />
      ) : null}

      <LimitationsAlert
        title="Notification features not available"
        limitations={[
          'No endpoint exists to create, delete, or bulk mark notifications as read.',
          'Delivery channel preferences, email/push settings, and quiet hours cannot be configured because the backend has no preferences API.',
          'Queued (PENDING) notifications are not yet delivered and cannot be marked read; the backend returns a conflict if you try.',
        ]}
      />
    </div>
  );
}
