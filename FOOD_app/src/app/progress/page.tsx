'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Scale } from 'lucide-react';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { formatLocalDate, parseLocalDate, shiftLocalDate } from '@/lib/nutrition';
import type { FoodLog, Profile, WeightLog } from '@/types/database';
import { WeightChart } from '@/components/WeightChart';
import {
  MacroHistoryChart,
  type DailyMacroBarDatum,
} from '@/components/MacroHistoryChart';
import { BottomNav } from '@/components/BottomNav';

export default function ProgressPage() {
  const router = useRouter();
  const [userId, setUserId] = useState<string | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [weightLogs, setWeightLogs] = useState<WeightLog[]>([]);
  const [recentFoodLogs, setRecentFoodLogs] = useState<FoodLog[]>([]);
  const [weightInput, setWeightInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [savingWeight, setSavingWeight] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const loadProgress = useCallback(async () => {
    const supabase = getSupabaseBrowserClient();
    setLoading(true);
    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        router.replace('/login');
        return;
      }

      setUserId(user.id);
      const today = formatLocalDate();
      const sevenDaysAgo = shiftLocalDate(today, -6);

      const [profileRes, weightRes, foodRes] = await Promise.all([
        supabase.from('profiles').select('*').eq('id', user.id).maybeSingle(),
        supabase
          .from('weight_logs')
          .select('*')
          .eq('user_id', user.id)
          .order('logged_at', { ascending: true }),
        supabase
          .from('food_logs')
          .select('*')
          .eq('user_id', user.id)
          .gte('log_date', sevenDaysAgo)
          .lte('log_date', today),
      ]);

      if (profileRes.data) {
        setProfile(profileRes.data as Profile);
      }
      setWeightLogs((weightRes.data as WeightLog[] | null) ?? []);
      setRecentFoodLogs((foodRes.data as FoodLog[] | null) ?? []);
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    void loadProgress();
  }, [loadProgress]);

  const weightSummary = useMemo(() => {
    const sorted = [...weightLogs].sort((a, b) => a.logged_at.localeCompare(b.logged_at));
    if (sorted.length === 0) {
      return { start: null, current: null, delta: null };
    }
    const start = Number(sorted[0].weight_kg);
    const current = Number(sorted[sorted.length - 1].weight_kg);
    return {
      start,
      current,
      delta: Math.round((current - start) * 10) / 10,
    };
  }, [weightLogs]);

  const sevenDayData = useMemo<DailyMacroBarDatum[]>(() => {
    const today = formatLocalDate();
    const dates: string[] = [];
    for (let offset = -6; offset <= 0; offset += 1) {
      dates.push(shiftLocalDate(today, offset));
    }

    return dates.map((dateStr) => {
      const dayItems = recentFoodLogs.filter((item) => item.log_date === dateStr);
      const proteinG = dayItems.reduce((sum, i) => sum + Number(i.protein || 0), 0);
      const carbsG = dayItems.reduce((sum, i) => sum + Number(i.carbs || 0), 0);
      const fatG = dayItems.reduce((sum, i) => sum + Number(i.fat || 0), 0);
      const totalCalories = dayItems.reduce((sum, i) => sum + Number(i.calories || 0), 0);
      const d = parseLocalDate(dateStr);

      return {
        date: dateStr,
        label: d.toLocaleDateString('en-US', { weekday: 'short' }),
        proteinKcal: Math.round(proteinG * 4),
        carbsKcal: Math.round(carbsG * 4),
        fatKcal: Math.round(fatG * 9),
        totalCalories: Math.round(totalCalories),
      };
    });
  }, [recentFoodLogs]);

  const handleLogWeight = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId || savingWeight) return;

    const parsed = Number(weightInput);
    if (!Number.isFinite(parsed) || parsed < 25 || parsed > 400) {
      setError('Enter a valid weight between 25 kg and 400 kg.');
      return;
    }

    setError(null);
    setSavingWeight(true);
    try {
      const supabase = getSupabaseBrowserClient();
      const today = formatLocalDate();
      const rounded = Math.round(parsed * 10) / 10;

      const { data, error: upsertError } = await supabase
        .from('weight_logs')
        .upsert(
          {
            user_id: userId,
            weight_kg: rounded,
            logged_at: today,
          },
          { onConflict: 'user_id,logged_at' }
        )
        .select('*')
        .single();

      if (upsertError || !data) {
        setError('Could not save weight entry.');
        return;
      }

      const saved = data as WeightLog;
      setWeightLogs((prev) => {
        const filtered = prev.filter((row) => row.logged_at !== saved.logged_at);
        return [...filtered, saved].sort((a, b) => a.logged_at.localeCompare(b.logged_at));
      });

      await supabase
        .from('profiles')
        .update({ current_weight_kg: rounded })
        .eq('id', userId);

      setWeightInput('');
      setToast('Weight logged');
      setTimeout(() => setToast(null), 2400);
    } finally {
      setSavingWeight(false);
    }
  };

  return (
    <div className="min-h-dvh bg-[#F7F7F5] pb-24">
      <header className="sticky top-0 z-20 bg-[#F7F7F5]/95 border-b border-neutral-200/80">
        <div className="max-w-lg mx-auto px-4 h-14 flex items-center justify-between">
          <h1 className="text-base font-semibold tracking-tight text-zinc-900">Progress</h1>
          <span className="text-xs font-medium text-neutral-500">Trends & Consistency</span>
        </div>
      </header>

      <main className="max-w-lg mx-auto px-4 pt-4 space-y-4">
        {loading ? (
          <div className="space-y-4">
            <div className="h-44 rounded-2xl bg-white border border-neutral-200/80 animate-pulse" />
            <div className="h-72 rounded-2xl bg-white border border-neutral-200/80 animate-pulse" />
          </div>
        ) : (
          <>
            {/* Weight Log Card */}
            <section className="bg-white rounded-2xl border border-neutral-200/80 shadow-card p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Scale className="w-4 h-4 text-emerald-700" strokeWidth={1.75} />
                  <h2 className="text-sm font-semibold text-zinc-900">Weight Check-In</h2>
                </div>
                <span className="text-xs text-neutral-500 tabular-nums">
                  {formatLocalDate()}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-xl bg-[#F7F7F5] p-3">
                  <p className="text-[10px] font-medium uppercase tracking-wider text-neutral-500">
                    Starting
                  </p>
                  <p className="text-sm font-semibold text-zinc-900 tabular-nums mt-0.5">
                    {weightSummary.start !== null ? `${weightSummary.start.toFixed(1)} kg` : '—'}
                  </p>
                </div>
                <div className="rounded-xl bg-[#F7F7F5] p-3">
                  <p className="text-[10px] font-medium uppercase tracking-wider text-neutral-500">
                    Current
                  </p>
                  <p
                    data-testid="current-weight-value"
                    className="text-sm font-semibold text-zinc-900 tabular-nums mt-0.5"
                  >
                    {weightSummary.current !== null
                      ? `${weightSummary.current.toFixed(1)} kg`
                      : '—'}
                  </p>
                </div>
                <div className="rounded-xl bg-[#F7F7F5] p-3">
                  <p className="text-[10px] font-medium uppercase tracking-wider text-neutral-500">
                    Change
                  </p>
                  <p className="text-sm font-semibold text-emerald-700 tabular-nums mt-0.5">
                    {weightSummary.delta !== null
                      ? `${weightSummary.delta > 0 ? '+' : ''}${weightSummary.delta.toFixed(1)} kg`
                      : '—'}
                  </p>
                </div>
              </div>

              <form onSubmit={handleLogWeight} className="flex gap-2">
                <input
                  type="number"
                  step="0.1"
                  min="25"
                  max="400"
                  data-testid="weight-log-input"
                  value={weightInput}
                  onChange={(e) => setWeightInput(e.target.value)}
                  placeholder="Today's weight (kg)"
                  className="flex-1 px-3.5 py-2.5 rounded-xl border border-neutral-200 text-sm text-zinc-900 tabular-nums focus:outline-none focus:border-zinc-900"
                  required
                />
                <button
                  type="submit"
                  disabled={savingWeight}
                  data-testid="weight-log-submit"
                  className="px-4 py-2.5 rounded-xl bg-zinc-900 text-white text-xs font-semibold hover:bg-zinc-800 disabled:opacity-50 active:scale-[0.98] transition-transform"
                >
                  {savingWeight ? 'Saving...' : 'Log Weight'}
                </button>
              </form>
              {error && <p className="text-xs font-medium text-rose-600">{error}</p>}
            </section>

            <WeightChart
              logs={weightLogs}
              targetWeightKg={
                profile?.target_weight_kg != null ? Number(profile.target_weight_kg) : null
              }
            />

            <MacroHistoryChart
              data={sevenDayData}
              calorieGoal={profile?.daily_calorie_goal ?? 2000}
            />
          </>
        )}
      </main>

      {toast && (
        <div
          role="status"
          className="fixed bottom-20 left-1/2 -translate-x-1/2 z-40 px-4 py-2 rounded-full bg-zinc-900 text-white text-xs font-medium shadow-card"
        >
          {toast}
        </div>
      )}

      <BottomNav />
    </div>
  );
}
