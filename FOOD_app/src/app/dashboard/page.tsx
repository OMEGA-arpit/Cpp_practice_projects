'use client';

import { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Zap } from 'lucide-react';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import {
  formatLocalDate,
  isValidLocalDateString,
  shiftLocalDate,
} from '@/lib/nutrition';
import type {
  ExerciseLog,
  FoodLog,
  MealType,
  Profile,
  WaterLog,
} from '@/types/database';
import { DateSelector } from '@/components/DateSelector';
import { CalorieRingCard } from '@/components/CalorieRingCard';
import { MealSectionCard } from '@/components/MealSectionCard';
import { WaterAndExerciseRow } from '@/components/WaterAndExerciseRow';
import { QuickAddModal } from '@/components/QuickAddModal';
import { BottomNav } from '@/components/BottomNav';

const MEAL_CONFIG: { type: MealType; title: string }[] = [
  { type: 'breakfast', title: 'Breakfast' },
  { type: 'lunch', title: 'Lunch' },
  { type: 'dinner', title: 'Dinner' },
  { type: 'snacks', title: 'Snacks' },
];

const DEFAULT_TARGETS = {
  daily_calorie_goal: 2000,
  protein_goal_g: 150,
  carbs_goal_g: 200,
  fat_goal_g: 65,
  water_goal_ml: 2500,
};

function DashboardContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryDate = searchParams.get('date');

  const [selectedDate, setSelectedDate] = useState<string>(() =>
    isValidLocalDateString(queryDate) ? queryDate : formatLocalDate()
  );
  const [userId, setUserId] = useState<string | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [foodLogs, setFoodLogs] = useState<FoodLog[]>([]);
  const [waterMl, setWaterMl] = useState<number>(0);
  const [exerciseLogs, setExerciseLogs] = useState<ExerciseLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (isValidLocalDateString(queryDate) && queryDate !== selectedDate) {
      setSelectedDate(queryDate);
    }
  }, [queryDate, selectedDate]);

  const showToast = useCallback((message: string) => {
    setToast(message);
    setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 2600);
  }, []);

  const loadDayData = useCallback(
    async (dateStr: string) => {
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

        const [profileRes, foodRes, waterRes, exerciseRes] = await Promise.all([
          supabase.from('profiles').select('*').eq('id', user.id).maybeSingle(),
          supabase
            .from('food_logs')
            .select('*')
            .eq('user_id', user.id)
            .eq('log_date', dateStr)
            .order('created_at', { ascending: true }),
          supabase
            .from('water_logs')
            .select('*')
            .eq('user_id', user.id)
            .eq('log_date', dateStr)
            .maybeSingle(),
          supabase
            .from('exercise_logs')
            .select('*')
            .eq('user_id', user.id)
            .eq('log_date', dateStr)
            .order('created_at', { ascending: true }),
        ]);

        if (profileRes.data) {
          setProfile(profileRes.data as Profile);
        }
        setFoodLogs((foodRes.data as FoodLog[] | null) ?? []);
        setWaterMl(((waterRes.data as WaterLog | null)?.amount_ml) ?? 0);
        setExerciseLogs((exerciseRes.data as ExerciseLog[] | null) ?? []);
      } finally {
        setLoading(false);
      }
    },
    [router]
  );

  useEffect(() => {
    void loadDayData(selectedDate);
  }, [selectedDate, loadDayData]);

  const handleDateChange = (nextDate: string) => {
    setSelectedDate(nextDate);
    router.replace(`/dashboard?date=${nextDate}`, { scroll: false });
  };

  const totals = useMemo(() => {
    const foodCalories = foodLogs.reduce((sum, item) => sum + Number(item.calories || 0), 0);
    const protein = foodLogs.reduce((sum, item) => sum + Number(item.protein || 0), 0);
    const carbs = foodLogs.reduce((sum, item) => sum + Number(item.carbs || 0), 0);
    const fat = foodLogs.reduce((sum, item) => sum + Number(item.fat || 0), 0);
    const exerciseCalories = exerciseLogs.reduce(
      (sum, item) => sum + Number(item.calories_burned || 0),
      0
    );
    return { foodCalories, protein, carbs, fat, exerciseCalories };
  }, [foodLogs, exerciseLogs]);

  const handleDeleteFood = async (id: string) => {
    const previous = foodLogs;
    setFoodLogs((prev) => prev.filter((item) => item.id !== id));

    const supabase = getSupabaseBrowserClient();
    const { error } = await supabase.from('food_logs').delete().eq('id', id);
    if (error) {
      setFoodLogs(previous);
      showToast('Could not delete item. Please try again.');
    } else {
      showToast('Food removed');
    }
  };

  const handleUpdateWater = async (nextAmountMl: number) => {
    if (!userId) return;
    const previous = waterMl;
    setWaterMl(nextAmountMl);

    const supabase = getSupabaseBrowserClient();
    const { error } = await supabase.from('water_logs').upsert(
      {
        user_id: userId,
        log_date: selectedDate,
        amount_ml: nextAmountMl,
      },
      { onConflict: 'user_id,log_date' }
    );

    if (error) {
      setWaterMl(previous);
      showToast('Failed to save water intake.');
    }
  };

  const handleAddExercise = async (payload: {
    activity_name: string;
    duration_minutes: number;
    calories_burned: number;
  }) => {
    if (!userId) return;
    const supabase = getSupabaseBrowserClient();
    const { data, error } = await supabase
      .from('exercise_logs')
      .insert({
        user_id: userId,
        log_date: selectedDate,
        ...payload,
      })
      .select('*')
      .single();

    if (error || !data) {
      showToast('Could not save workout.');
      return;
    }

    setExerciseLogs((prev) => [...prev, data as ExerciseLog]);
    showToast('Workout logged');
  };

  const handleQuickAdd = async (payload: {
    meal_type: MealType;
    food_name: string;
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
  }) => {
    if (!userId) return;
    const supabase = getSupabaseBrowserClient();
    const { data, error } = await supabase
      .from('food_logs')
      .insert({
        user_id: userId,
        log_date: selectedDate,
        meal_type: payload.meal_type,
        food_name: payload.food_name,
        brand: null,
        barcode: null,
        serving_qty: 1,
        serving_unit: 'serving',
        calories: payload.calories,
        protein: payload.protein,
        carbs: payload.carbs,
        fat: payload.fat,
        fiber: 0,
      })
      .select('*')
      .single();

    if (error || !data) {
      showToast('Could not save quick add.');
      return;
    }

    setFoodLogs((prev) => [...prev, data as FoodLog]);
    showToast('Added to diary');
  };

  const handleCopyYesterday = async (): Promise<number> => {
    if (!userId) return 0;
    const supabase = getSupabaseBrowserClient();
    const yesterday = shiftLocalDate(selectedDate, -1);

    const { data: yesterdayItems, error: fetchError } = await supabase
      .from('food_logs')
      .select('*')
      .eq('user_id', userId)
      .eq('log_date', yesterday);

    if (fetchError || !yesterdayItems || yesterdayItems.length === 0) {
      return 0;
    }

    const rowsToInsert = (yesterdayItems as FoodLog[]).map((item) => ({
      user_id: userId,
      log_date: selectedDate,
      meal_type: item.meal_type,
      food_name: item.food_name,
      brand: item.brand,
      barcode: item.barcode,
      serving_qty: item.serving_qty,
      serving_unit: item.serving_unit,
      calories: item.calories,
      protein: item.protein,
      carbs: item.carbs,
      fat: item.fat,
      fiber: item.fiber,
    }));

    const { data: inserted, error: insertError } = await supabase
      .from('food_logs')
      .insert(rowsToInsert)
      .select('*');

    if (insertError || !inserted) {
      showToast("Failed to copy yesterday's meals.");
      return 0;
    }

    setFoodLogs((prev) => [...prev, ...(inserted as FoodLog[])]);
    showToast(`Copied ${inserted.length} items from yesterday`);
    return inserted.length;
  };

  const calorieGoal = profile?.daily_calorie_goal ?? DEFAULT_TARGETS.daily_calorie_goal;
  const proteinGoal = profile?.protein_goal_g ?? DEFAULT_TARGETS.protein_goal_g;
  const carbsGoal = profile?.carbs_goal_g ?? DEFAULT_TARGETS.carbs_goal_g;
  const fatGoal = profile?.fat_goal_g ?? DEFAULT_TARGETS.fat_goal_g;
  const waterGoal = profile?.water_goal_ml ?? DEFAULT_TARGETS.water_goal_ml;

  return (
    <div className="min-h-dvh bg-[#F7F7F5] pb-24">
      <DateSelector selectedDate={selectedDate} onChangeDate={handleDateChange} />

      <main className="max-w-lg mx-auto px-4 pt-4 space-y-4">
        {profile && !profile.onboarding_completed && (
          <div className="bg-white rounded-2xl border border-emerald-200 px-4 py-3 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-zinc-900">
                Personalize your daily targets
              </p>
              <p className="text-xs text-neutral-500 mt-0.5">
                Calculate your BMR and macro targets in under a minute.
              </p>
            </div>
            <Link
              href="/onboarding"
              className="shrink-0 px-3 py-1.5 rounded-xl bg-zinc-900 text-white text-xs font-medium hover:bg-zinc-800"
            >
              Set Up
            </Link>
          </div>
        )}

        {loading ? (
          <div className="space-y-4" aria-label="Loading daily summary">
            <div className="bg-white rounded-2xl border border-neutral-200/80 p-5 h-[360px] animate-pulse" />
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-white rounded-2xl border border-neutral-200/80 h-32 animate-pulse" />
              <div className="bg-white rounded-2xl border border-neutral-200/80 h-32 animate-pulse" />
            </div>
            <div className="bg-white rounded-2xl border border-neutral-200/80 h-28 animate-pulse" />
          </div>
        ) : (
          <>
            <CalorieRingCard
              calorieGoal={calorieGoal}
              foodCalories={totals.foodCalories}
              exerciseCalories={totals.exerciseCalories}
              protein={totals.protein}
              proteinGoal={proteinGoal}
              carbs={totals.carbs}
              carbsGoal={carbsGoal}
              fat={totals.fat}
              fatGoal={fatGoal}
            />

            <div className="flex items-center justify-between pt-1">
              <h1 className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
                Food Diary
              </h1>
              <button
                type="button"
                onClick={() => setQuickAddOpen(true)}
                data-testid="open-quick-add"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-neutral-200/80 text-xs font-medium text-zinc-900 hover:bg-neutral-50 active:scale-[0.97] transition-transform"
              >
                <Zap className="w-3.5 h-3.5 text-emerald-700" strokeWidth={1.75} />
                Quick Add / Copy
              </button>
            </div>

            <div className="space-y-3">
              {MEAL_CONFIG.map((meal) => (
                <MealSectionCard
                  key={meal.type}
                  mealType={meal.type}
                  title={meal.title}
                  selectedDate={selectedDate}
                  items={foodLogs.filter((item) => item.meal_type === meal.type)}
                  onDeleteItem={handleDeleteFood}
                />
              ))}
            </div>

            <WaterAndExerciseRow
              waterMl={waterMl}
              waterGoalMl={waterGoal}
              exerciseLogs={exerciseLogs}
              onUpdateWater={handleUpdateWater}
              onAddExercise={handleAddExercise}
            />
          </>
        )}
      </main>

      <QuickAddModal
        open={quickAddOpen}
        onClose={() => setQuickAddOpen(false)}
        onQuickAdd={handleQuickAdd}
        onCopyYesterday={handleCopyYesterday}
      />

      {toast && (
        <div
          role="status"
          className="fixed bottom-20 left-1/2 -translate-x-1/2 z-40 px-4 py-2 rounded-full bg-zinc-900 text-white text-xs font-medium shadow-card"
        >
          {toast}
        </div>
      )}

      <BottomNav activeDate={selectedDate} />
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-dvh bg-[#F7F7F5] flex items-center justify-center text-xs text-neutral-500">
          Loading diary...
        </div>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}
