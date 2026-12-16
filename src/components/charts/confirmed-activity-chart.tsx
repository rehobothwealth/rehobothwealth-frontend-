'use client';

import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatAmount } from '@/lib/formatting/amount';

const TOOLTIP_STYLE = {
  backgroundColor: 'var(--card)',
  border: '1px solid var(--border)',
  borderRadius: 12,
  fontSize: 12,
  color: 'var(--foreground)',
};

export interface ConfirmedActivityDatum {
  symbol: string;
  deposits: number;
  withdrawals: number;
}

export function ConfirmedActivityChart({ data }: { data: ConfirmedActivityDatum[] }) {
  return (
    <div className="h-[300px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
          <XAxis
            dataKey="symbol"
            tick={{ fill: 'var(--muted-foreground)', fontSize: 11 }}
            stroke="var(--border)"
          />
          <YAxis tick={{ fill: 'var(--muted-foreground)', fontSize: 11 }} stroke="var(--border)" />
          <Tooltip
            contentStyle={TOOLTIP_STYLE}
            labelStyle={{ color: 'var(--foreground)', fontWeight: 600 }}
            formatter={(value: unknown, name: unknown) => {
              const numeric = typeof value === 'number' ? value : Number(value);
              return [
                Number.isFinite(numeric)
                  ? formatAmount(String(numeric), { maxFractionDigits: 7 })
                  : String(value),
                name === 'deposits' ? 'Confirmed deposits' : 'Confirmed withdrawals',
              ];
            }}
          />
          <Legend
            wrapperStyle={{ fontSize: 12 }}
            formatter={(value: string) =>
              value === 'deposits' ? 'Confirmed deposits' : 'Confirmed withdrawals'
            }
          />
          <Bar dataKey="deposits" fill="var(--color-chart-1)" radius={[4, 4, 0, 0]} />
          <Bar dataKey="withdrawals" fill="var(--color-chart-2)" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
