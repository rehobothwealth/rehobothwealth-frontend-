import { ShieldCheck } from 'lucide-react';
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
import { formatDateTime } from '@/lib/formatting/date';
import type { RiskDecision } from '@/types/api';

export function RiskDecisionBlock({ riskDecision }: { riskDecision: RiskDecision }) {
  return (
    <div className="space-y-3 rounded-lg border border-border/70 bg-muted/20 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-1.5 text-sm font-semibold">
          <ShieldCheck className="size-4 text-primary" aria-hidden="true" />
          Backend risk evaluation
        </p>
        <Badge variant={riskDecision.allowed ? 'success' : 'destructive'}>
          {riskDecision.decision === 'ALLOW' ? 'Allowed' : 'Denied'}
        </Badge>
      </div>
      <p className="text-[0.6875rem] text-muted-foreground">
        Evaluated {formatDateTime(riskDecision.evaluatedAt)} by the backend deterministic risk
        engine.
      </p>
      {riskDecision.reasons.length > 0 ? (
        <ul className="list-disc space-y-1 pl-4 text-xs">
          {riskDecision.reasons.map((reason) => (
            <li key={reason}>{reason}</li>
          ))}
        </ul>
      ) : null}
      {riskDecision.checks.length > 0 ? (
        <TableWrapper className="bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Metric</TableHead>
                <TableHead>Window</TableHead>
                <TableHead className="text-right">Observed</TableHead>
                <TableHead className="text-right">Effective limit</TableHead>
                <TableHead>Result</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {riskDecision.checks.map((check) => (
                <TableRow key={`${check.metric}-${check.window}`}>
                  <TableCell>
                    <span className="font-mono text-[0.6875rem]">{check.metric}</span>
                    {check.sources.length > 0 ? (
                      <span className="mt-0.5 block text-[0.625rem] text-muted-foreground">
                        {check.sources.map((source) => source.source).join(', ')}
                      </span>
                    ) : null}
                  </TableCell>
                  <TableCell className="text-xs">{check.window}</TableCell>
                  <TableCell className="text-right font-numeric text-xs">
                    {check.observed}
                  </TableCell>
                  <TableCell className="text-right font-numeric text-xs">
                    {check.effectiveLimit}
                  </TableCell>
                  <TableCell>
                    <Badge variant={check.passed ? 'success' : 'destructive'}>
                      {check.passed ? 'Pass' : 'Fail'}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableWrapper>
      ) : null}
    </div>
  );
}
