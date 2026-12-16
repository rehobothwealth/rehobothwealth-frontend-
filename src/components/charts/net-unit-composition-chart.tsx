'use client';

import { Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { formatAmount } from '@/lib/formatting/amount';

const CHART_COLORS = [
  'var(--color-chart-1)',
  'var(--color-chart-2)',
  'var(--color-chart-3)',
  'var(--color-chart-4)',
  'var(--color-chart-5)',
];

const TOOLTIP_STYLE = {
  backgroundColor: 'var(--card)',
  border: '1px solid var(--border)',
  borderRadius: 12,
  fontSize: 12,
  color: 'var(--foreground)',
};

export interface NetUnitDatum {
  symbol: string;
  netUnits: number;
}

export function NetUnitCompositionChart({
  data,
  totalPositiveNetUnits,
}: {
  data: NetUnitDatum[];
  totalPositiveNetUnits: number;
}) {
  return (
    <div className="h-[260px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            dataKey="netUnits"
            nameKey="symbol"
            innerRadius={58}
            outerRadius={92}
            paddingAngle={2}
            stroke="var(--card)"
          >
            {data.map((entry, index) => (
              <Cell
                key={`${entry.symbol}-${index}`}
                fill={CHART_COLORS[index % CHART_COLORS.length]}
              />
            ))}
          </Pie>
          <Tooltip
            contentStyle={TOOLTIP_STYLE}
            formatter={(value: unknown, name: unknown) => {
              const numeric = typeof value === 'number' ? value : Number(value);
              const share =
                totalPositiveNetUnits > 0 && Number.isFinite(numeric)
                  ? ((numeric / totalPositiveNetUnits) * 100).toFixed(2)
                  : '0.00';
              return [
                `${Number.isFinite(numeric) ? formatAmount(String(numeric), { maxFractionDigits: 7 }) : String(value)} units (${share}% of positive net units)`,
                String(name),
              ];
            }}
          />
          <Legend wrapperStyle={{ fontSize: 12 }} />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
