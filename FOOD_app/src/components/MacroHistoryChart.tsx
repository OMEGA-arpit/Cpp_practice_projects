'use client';

import {
  Bar,
  BarChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

export interface DailyMacroBarDatum {
  date: string;
  label: string;
  proteinKcal: number;
  carbsKcal: number;
  fatKcal: number;
  totalCalories: number;
}

interface MacroHistoryChartProps {
  data: DailyMacroBarDatum[];
  calorieGoal: number;
}

export function MacroHistoryChart({ data, calorieGoal }: MacroHistoryChartProps) {
  const hasAnyCalories = data.some((d) => d.totalCalories > 0);

  return (
    <section
      data-testid="macro-history-chart-card"
      className="bg-white rounded-2xl border border-neutral-200/80 shadow-card p-5 space-y-4"
    >
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-zinc-900">7-Day Calorie & Macro Intake</h2>
          <p className="text-xs text-neutral-500 mt-0.5 tabular-nums">
            Goal line: {calorieGoal.toLocaleString()} kcal/day
          </p>
        </div>
        <div className="flex items-center gap-2 text-[11px] font-medium text-neutral-600">
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-blue-600" /> P
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-amber-600" /> C
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-orange-600" /> F
          </span>
        </div>
      </div>

      {!hasAnyCalories ? (
        <div className="h-[220px] rounded-xl bg-[#F7F7F5] border border-neutral-200/70 flex flex-col items-center justify-center px-6 text-center">
          <p className="text-sm font-medium text-zinc-900">No meals logged in the last 7 days</p>
          <p className="text-xs text-neutral-500 mt-1">
            Your daily calorie and macro breakdown will appear here as you log meals.
          </p>
        </div>
      ) : (
        <div className="w-full h-[260px]">
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={data} margin={{ top: 10, right: 10, left: -16, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 11, fill: '#71717A' }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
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
              />
              <ReferenceLine
                y={calorieGoal}
                stroke="#15803D"
                strokeDasharray="5 5"
                strokeWidth={1.5}
              />
              <Bar dataKey="proteinKcal" name="Protein (kcal)" stackId="a" fill="#2563EB" />
              <Bar dataKey="carbsKcal" name="Carbs (kcal)" stackId="a" fill="#D97706" />
              <Bar
                dataKey="fatKcal"
                name="Fat (kcal)"
                stackId="a"
                fill="#EA580C"
                radius={[4, 4, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
}
