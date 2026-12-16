import { NetworkNotice } from '@/components/shared/network-badge';
import { EmptyState } from '@/components/shared/empty-state';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  TableWrapper,
} from '@/components/ui/table';
import { ASSET_TYPE_LABELS, networkLabel } from '@/lib/formatting/labels';
import { formatAmount } from '@/lib/formatting/amount';
import type { ConfirmedNetUnits } from '@/types/api';

export function ConfirmedNetUnitsTable({
  rows,
  emptyTitle = 'No confirmed balances yet',
  emptyDescription = 'Confirmed net units appear here after backend deposit and withdrawal records are reconciled on-chain.',
}: {
  rows: ConfirmedNetUnits[];
  emptyTitle?: string;
  emptyDescription?: string;
}) {
  if (rows.length === 0) {
    return <EmptyState compact title={emptyTitle} description={emptyDescription} />;
  }
  return (
    <TableWrapper>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Asset</TableHead>
            <TableHead>Type</TableHead>
            <TableHead>Network</TableHead>
            <TableHead className="text-right">Confirmed deposits</TableHead>
            <TableHead className="text-right">Confirmed withdrawals</TableHead>
            <TableHead className="text-right">Net units</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={`${row.assetId ?? row.symbol}-${row.network ?? 'unknown'}`}>
              <TableCell>
                <div className="flex flex-col">
                  <span className="font-medium">{row.symbol}</span>
                  <span className="text-xs text-muted-foreground">{row.name}</span>
                </div>
              </TableCell>
              <TableCell>
                <span className="text-xs text-muted-foreground">
                  {row.assetType ? ASSET_TYPE_LABELS[row.assetType] : 'Unknown'}
                </span>
              </TableCell>
              <TableCell>
                <span className="inline-flex items-center gap-2 text-xs text-muted-foreground">
                  {row.network ? networkLabel(row.network) : 'Unspecified'}
                  {row.network?.toLowerCase() === 'testnet' ? (
                    <Badge variant="warning" className="px-1.5 py-0 text-[0.625rem]">
                      Testnet
                    </Badge>
                  ) : null}
                </span>
              </TableCell>
              <TableCell className="text-right font-numeric">
                {formatAmount(row.confirmedDeposits, { maxFractionDigits: row.decimals ?? 7 })}
              </TableCell>
              <TableCell className="text-right font-numeric">
                {formatAmount(row.confirmedWithdrawals, { maxFractionDigits: row.decimals ?? 7 })}
              </TableCell>
              <TableCell className="text-right font-numeric font-semibold">
                {formatAmount(row.netUnits, { maxFractionDigits: row.decimals ?? 7 })}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableWrapper>
  );
}

export { NetworkNotice };
