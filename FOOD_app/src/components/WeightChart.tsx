'use client';

import { useMemo, useState } from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatLocalDate, parseLocalDate, shiftLocalDate } from '@/lib/nutrition';
import type { WeightLog } from '@/types/database';

type RangeKey = '7D' | '30D' | '90D' | 'ALL';

interface WeightChartProps {
  logs: WeightLog[];
  targetWeightKg: number | null;
}

const RANGES: { key: RangeKey; days: number | null }[] = [
  { key: '7D', days: 7 },
  { key: '30D', days: 30 },
  { key: '90D', days: 90 },
  { key: 'ALL', days: null },
];

export function WeightChart({ logs, targetWeightKg }: WeightChartProps) {
  const [range, setRange] = useState<RangeKey>('30D');

  const chartData = useMemo(() => {
    const today = formatLocalDate();
    const selectedRange = RANGES.find((r) => r.key === range);
    const cutoff =
      selectedRange?.days != null ? shiftLocalDate(today, -selectedRange.days) : null;

    return [...logs]
      .sort((a, b) => a.logged_at.localeCompare(b.logged_at))
      .filter((entry) => (!cutoff ? true : entry.logged_at >= cutoff))
      .map((entry) => {
        const d = parseLocalDate(entry.logged_at);
        return {
          date: entry.logged_at,
          label: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
          weight: Number(entry.weight_kg),
        };
      });
  }, [logs, range]);

  const yDomain = useMemo((): [number, number] => {
    const values = chartData.map((d) => d.weight);
    if (targetWeightKg !== null) values.push(targetWeightKg);
    if (values.length === 0) return [50, 90];
    const min = Math.floor(Math.min(...values) - 2);
    const max = Math.ceil(Math.max(...values) + 2);
    return [Math.max(20, min), max];
  }, [chartData, targetWeightKg]);

  return (
    <section
      data-testid="weight-chart-card"
      className="bg-white rounded-2xl border border-neutral-200/80 shadow-card p-5 space-y-4"
    >
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-zinc-900">Weight Trend</h2>
          {targetWeightKg !== null && (
            <p className="text-xs text-neutral-500 mt-0.5 tabular-nums">
              Target: {targetWeightKg.toFixed(1)} kg
            </p>
          )}
        </div>

        <div className="flex items-center gap-1 bg-neutral-100 p-1 rounded-xl">
          {RANGES.map((r) => (
            <button
              key={r.key}
              type="button"
              onClick={() => setRange(r.key)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors ${
                range === r.key
                  ? 'bg-white text-zinc-900 shadow-card'
                  : 'text-neutral-500 hover:text-zinc-900'
              }`}
            >
              {r.key}
            </button>
          ))}
        </div>
      </div>

      {chartData.length < 2 ? (
        <div className="h-[220px] rounded-xl bg-[#F7F7F5] border border-neutral-200/70 flex flex-col items-center justify-center px-6 text-center">
          <p className="text-sm font-medium text-zinc-900">
            {chartData.length === 0
              ? 'No weight entries yet'
              : 'Log one more weight entry to draw your trend line'}
          </p>
          <p className="text-xs text-neutral-500 mt-1">
            Consistent morning weigh-ins show the clearest long-term progress.
          </p>
        </div>
      ) : (
        <div className="w-full h-[260px]">
          <ResponsiveContainer width="100%" height={260}>
            <LineChart data={chartData} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 11, fill: '#71717A' }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                domain={yDomain}
                tick={{ fontSize: 11, fill: '#71717A' }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#FFFFFF',
                  borderColor: '#E5E7EB',
                  borderRadius: '12px',
                  fontSize: '12px',
                }}
                formatter={(val: number) => [`${val.toFixed(1)} kg`, 'Weight']}
              />
              {targetWeightKg !== null && (
                <ReferenceLine
                  y={targetWeightKg}
                  stroke="#15803D"
                  strokeDasharray="5 5"
                  strokeWidth={1.5}
                />
              )}
              <Line
                type="monotone"
                dataKey="weight"
                stroke="#18181B"
                strokeWidth={2.25}
                dot={{ r: 3.5, fill: '#18181B', strokeWidth: 0 }}
                activeDot={{ r: 5, fill: '#15803D' }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
}
