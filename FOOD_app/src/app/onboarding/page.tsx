'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AlertTriangle, ArrowLeft, ArrowRight, Check } from 'lucide-react';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import {
  calculateMacroSplit,
  calculateNutritionTargets,
  clampBodyMetrics,
  formatLocalDate,
  getSafeCalorieFloor,
} from '@/lib/nutrition';
import type { ActivityLevel, FitnessGoal, Gender } from '@/types/database';

const ACTIVITY_OPTIONS: {
  id: ActivityLevel;
  title: string;
  description: string;
}[] = [
  {
    id: 'sedentary',
    title: 'Sedentary',
    description: 'Desk job, little to no structured exercise',
  },
  {
    id: 'lightly_active',
    title: 'Lightly Active',
    description: 'Light workouts or walking 1-3 days/week',
  },
  {
    id: 'moderately_active',
    title: 'Moderately Active',
    description: 'Moderate training 3-5 days/week',
  },
  {
    id: 'very_active',
    title: 'Very Active',
    description: 'Intense training or physical work 6-7 days/week',
  },
];

const GOAL_OPTIONS: {
  id: FitnessGoal;
  title: string;
  description: string;
}[] = [
  { id: 'lose', title: 'Lose Weight', description: 'Steady ~500 kcal/day deficit' },
  { id: 'maintain', title: 'Maintain Weight', description: 'Match daily energy expenditure' },
  { id: 'gain', title: 'Gain Muscle', description: 'Lean ~300 kcal/day surplus' },
];

export default function OnboardingPage() {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [userId, setUserId] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | null>(null);

  // Step 1: Body Metrics
  const [gender, setGender] = useState<Gender>('male');
  const [age, setAge] = useState('28');
  const [heightCm, setHeightCm] = useState('175');
  const [currentWeightKg, setCurrentWeightKg] = useState('78');
  const [targetWeightKg, setTargetWeightKg] = useState('72');

  // Step 2: Lifestyle & Goal
  const [activityLevel, setActivityLevel] = useState<ActivityLevel>('moderately_active');
  const [goal, setGoal] = useState<FitnessGoal>('lose');

  // Step 3: Custom fine-tuning
  const [customCalories, setCustomCalories] = useState<number | null>(null);
  const [customProtein, setCustomProtein] = useState<number | null>(null);
  const [customCarbs, setCustomCarbs] = useState<number | null>(null);
  const [customFat, setCustomFat] = useState<number | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const verifyUser = async () => {
      const supabase = getSupabaseBrowserClient();
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();
      if (authError || !user) {
        router.replace('/login');
        return;
      }
      setUserId(user.id);
      setUserEmail(user.email ?? null);
    };
    void verifyUser();
  }, [router]);

  const metrics = useMemo(
    () =>
      clampBodyMetrics({
        age: Number(age) || 28,
        heightCm: Number(heightCm) || 175,
        weightKg: Number(currentWeightKg) || 78,
      }),
    [age, heightCm, currentWeightKg]
  );

  const calculated = useMemo(
    () =>
      calculateNutritionTargets({
        gender,
        age: metrics.age,
        heightCm: metrics.heightCm,
        weightKg: metrics.weightKg,
        activityLevel,
        goal,
      }),
    [gender, metrics, activityLevel, goal]
  );

  const safeFloor = getSafeCalorieFloor(gender);
  const activeCalories = customCalories ?? calculated.dailyCalorieGoal;
  const isBelowFloor = activeCalories < safeFloor;
  const activeProtein = customProtein ?? calculated.proteinGoalG;
  const activeCarbs = customCarbs ?? calculated.carbsGoalG;
  const activeFat = customFat ?? calculated.fatGoalG;

  const handleStep1Next = () => {
    const parsedAge = Number(age);
    const parsedHeight = Number(heightCm);
    const parsedWeight = Number(currentWeightKg);
    const parsedTarget = Number(targetWeightKg);

    if (parsedAge < 13 || parsedAge > 120) {
      setError('Age must be between 13 and 120.');
      return;
    }
    if (parsedHeight < 100 || parsedHeight > 260) {
      setError('Height must be between 100 cm and 260 cm.');
      return;
    }
    if (parsedWeight < 25 || parsedWeight > 400 || parsedTarget < 25 || parsedTarget > 400) {
      setError('Weights must be between 25 kg and 400 kg.');
      return;
    }

    setError(null);
    setStep(2);
  };

  const handleStep2Next = () => {
    setError(null);
    setCustomCalories(calculated.dailyCalorieGoal);
    setCustomProtein(calculated.proteinGoalG);
    setCustomCarbs(calculated.carbsGoalG);
    setCustomFat(calculated.fatGoalG);
    setStep(3);
  };

  const handleCalorieSliderChange = (nextVal: number) => {
    setCustomCalories(nextVal);
    const split = calculateMacroSplit(Math.max(safeFloor, nextVal), goal);
    setCustomProtein(split.proteinGoalG);
    setCustomCarbs(split.carbsGoalG);
    setCustomFat(split.fatGoalG);
  };

  const handleComplete = async () => {
    if (!userId || submitting) return;

    const enforcedCalories = Math.max(safeFloor, Math.round(activeCalories));
    setSubmitting(true);
    setError(null);

    try {
      const supabase = getSupabaseBrowserClient();
      const today = formatLocalDate();
      const clampedTargetWeight = Math.min(400, Math.max(25, Number(targetWeightKg) || metrics.weightKg));

      const { error: profileError } = await supabase.from('profiles').upsert({
        id: userId,
        email: userEmail,
        gender,
        age: metrics.age,
        height_cm: metrics.heightCm,
        current_weight_kg: metrics.weightKg,
        target_weight_kg: clampedTargetWeight,
        activity_level: activityLevel,
        goal,
        daily_calorie_goal: enforcedCalories,
        protein_goal_g: Math.max(0, Math.round(activeProtein)),
        carbs_goal_g: Math.max(0, Math.round(activeCarbs)),
        fat_goal_g: Math.max(0, Math.round(activeFat)),
        water_goal_ml: 2500,
        onboarding_completed: true,
      });

      if (profileError) {
        console.error('Supabase profile upsert failed:', profileError);
        setError(`Could not save your nutrition plan: ${profileError.message}`);
        return;
      }

      await supabase.from('weight_logs').upsert(
        {
          user_id: userId,
          weight_kg: metrics.weightKg,
          logged_at: today,
        },
        { onConflict: 'user_id,logged_at' }
      );

      router.replace('/dashboard');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="min-h-dvh bg-[#F7F7F5] px-4 py-8">
      <div className="max-w-lg mx-auto space-y-6">
        {/* Progress Indicator */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs font-medium text-neutral-500">
            <span>Step {step} of 3</span>
            <span className="tabular-nums">{Math.round((step / 3) * 100)}%</span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-neutral-200 overflow-hidden">
            <div
              className="h-full bg-emerald-700 rounded-full transition-all duration-300"
              style={{ width: `${(step / 3) * 100}%` }}
            />
          </div>
        </div>

        {/* STEP 1: BODY METRICS */}
        {step === 1 && (
          <section className="bg-white rounded-2xl border border-neutral-200/80 shadow-card p-6 space-y-5">
            <div>
              <h1 className="text-xl font-semibold tracking-tight text-zinc-900">
                Your Body Metrics
              </h1>
              <p className="text-xs text-neutral-500 mt-1">
                Used to estimate your Basal Metabolic Rate via the Mifflin-St Jeor equation.
              </p>
            </div>

            <div>
              <span className="block text-xs font-medium text-neutral-600 mb-2">Gender</span>
              <div className="grid grid-cols-3 gap-2">
                {(['male', 'female', 'other'] as const).map((g) => (
                  <button
                    key={g}
                    type="button"
                    data-testid={`gender-${g}`}
                    onClick={() => setGender(g)}
                    className={`py-2.5 rounded-xl border text-xs font-semibold capitalize transition-colors ${
                      gender === g
                        ? 'bg-zinc-900 text-white border-zinc-900'
                        : 'bg-white text-zinc-700 border-neutral-200 hover:bg-neutral-50'
                    }`}
                  >
                    {g}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="ob-age"
                  className="block text-xs font-medium text-neutral-600 mb-1"
                >
                  Age (years)
                </label>
                <input
                  id="ob-age"
                  data-testid="ob-age-input"
                  type="number"
                  min="13"
                  max="120"
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-200 text-sm text-zinc-900 tabular-nums focus:outline-none focus:border-zinc-900"
                />
              </div>
              <div>
                <label
                  htmlFor="ob-height"
                  className="block text-xs font-medium text-neutral-600 mb-1"
                >
                  Height (cm)
                </label>
                <input
                  id="ob-height"
                  data-testid="ob-height-input"
                  type="number"
                  min="100"
                  max="260"
                  value={heightCm}
                  onChange={(e) => setHeightCm(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-200 text-sm text-zinc-900 tabular-nums focus:outline-none focus:border-zinc-900"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="ob-current-weight"
                  className="block text-xs font-medium text-neutral-600 mb-1"
                >
                  Current Weight (kg)
                </label>
                <input
                  id="ob-current-weight"
                  data-testid="ob-current-weight-input"
                  type="number"
                  min="25"
                  max="400"
                  step="0.1"
                  value={currentWeightKg}
                  onChange={(e) => setCurrentWeightKg(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-200 text-sm text-zinc-900 tabular-nums focus:outline-none focus:border-zinc-900"
                />
              </div>
              <div>
                <label
                  htmlFor="ob-target-weight"
                  className="block text-xs font-medium text-neutral-600 mb-1"
                >
                  Target Weight (kg)
                </label>
                <input
                  id="ob-target-weight"
                  data-testid="ob-target-weight-input"
                  type="number"
                  min="25"
                  max="400"
                  step="0.1"
                  value={targetWeightKg}
                  onChange={(e) => setTargetWeightKg(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-200 text-sm text-zinc-900 tabular-nums focus:outline-none focus:border-zinc-900"
                />
              </div>
            </div>

            {error && <p className="text-xs font-medium text-rose-600">{error}</p>}

            <button
              type="button"
              onClick={handleStep1Next}
              data-testid="ob-next-step1"
              className="w-full py-3 rounded-xl bg-zinc-900 text-white text-sm font-semibold hover:bg-zinc-800 active:scale-[0.98] transition-transform flex items-center justify-center gap-1.5"
            >
              Continue
              <ArrowRight className="w-4 h-4" strokeWidth={2} />
            </button>
          </section>
        )}

        {/* STEP 2: LIFESTYLE & GOAL */}
        {step === 2 && (
          <section className="bg-white rounded-2xl border border-neutral-200/80 shadow-card p-6 space-y-5">
            <div>
              <h1 className="text-xl font-semibold tracking-tight text-zinc-900">
                Activity & Goal
              </h1>
              <p className="text-xs text-neutral-500 mt-1">
                We combine your BMR with daily activity to calculate your TDEE.
              </p>
            </div>

            <div className="space-y-2">
              <span className="block text-xs font-medium text-neutral-600">Activity Level</span>
              {ACTIVITY_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  data-testid={`activity-${opt.id}`}
                  onClick={() => setActivityLevel(opt.id)}
                  className={`w-full text-left p-3.5 rounded-xl border transition-colors ${
                    activityLevel === opt.id
                      ? 'border-zinc-900 bg-neutral-50'
                      : 'border-neutral-200 bg-white hover:bg-neutral-50/70'
                  }`}
                >
                  <p className="text-sm font-semibold text-zinc-900">{opt.title}</p>
                  <p className="text-xs text-neutral-500 mt-0.5">{opt.description}</p>
                </button>
              ))}
            </div>

            <div className="space-y-2">
              <span className="block text-xs font-medium text-neutral-600">Primary Goal</span>
              <div className="grid grid-cols-3 gap-2">
                {GOAL_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    data-testid={`goal-${opt.id}`}
                    onClick={() => setGoal(opt.id)}
                    className={`p-3 rounded-xl border text-left transition-colors ${
                      goal === opt.id
                        ? 'border-zinc-900 bg-zinc-900 text-white'
                        : 'border-neutral-200 bg-white text-zinc-900 hover:bg-neutral-50'
                    }`}
                  >
                    <p className="text-xs font-semibold">{opt.title}</p>
                    <p
                      className={`text-[11px] mt-0.5 ${
                        goal === opt.id ? 'text-neutral-300' : 'text-neutral-500'
                      }`}
                    >
                      {opt.description}
                    </p>
                  </button>
                ))}
              </div>
            </div>

            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="px-4 py-3 rounded-xl border border-neutral-200 text-sm font-medium text-zinc-700 hover:bg-neutral-50 flex items-center gap-1"
              >
                <ArrowLeft className="w-4 h-4" strokeWidth={1.75} />
                Back
              </button>
              <button
                type="button"
                onClick={handleStep2Next}
                data-testid="ob-next-step2"
                className="flex-1 py-3 rounded-xl bg-zinc-900 text-white text-sm font-semibold hover:bg-zinc-800 active:scale-[0.98] transition-transform flex items-center justify-center gap-1.5"
              >
                See My Plan
                <ArrowRight className="w-4 h-4" strokeWidth={2} />
              </button>
            </div>
          </section>
        )}

        {/* STEP 3: PERSONALIZED PLAN */}
        {step === 3 && (
          <section className="bg-white rounded-2xl border border-neutral-200/80 shadow-card p-6 space-y-5">
            <div>
              <h1 className="text-xl font-semibold tracking-tight text-zinc-900">
                Your Personalized Plan
              </h1>
              <p className="text-xs text-neutral-500 mt-1">
                Fine-tune your daily targets below or accept our evidence-based defaults.
              </p>
            </div>

            {/* BMR & TDEE Summary */}
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-[#F7F7F5] border border-neutral-200/80 p-3.5">
                <p className="text-[11px] font-medium uppercase tracking-wider text-neutral-500">
                  Estimated BMR
                </p>
                <p className="text-lg font-semibold text-zinc-900 tabular-nums mt-0.5">
                  {calculated.bmr.toLocaleString()}{' '}
                  <span className="text-xs font-normal text-neutral-500">kcal</span>
                </p>
              </div>
              <div className="rounded-xl bg-[#F7F7F5] border border-neutral-200/80 p-3.5">
                <p className="text-[11px] font-medium uppercase tracking-wider text-neutral-500">
                  Maintenance TDEE
                </p>
                <p className="text-lg font-semibold text-zinc-900 tabular-nums mt-0.5">
                  {calculated.tdee.toLocaleString()}{' '}
                  <span className="text-xs font-normal text-neutral-500">kcal</span>
                </p>
              </div>
            </div>

            {/* Daily Calorie Goal */}
            <div className="space-y-2">
              <div className="flex items-baseline justify-between">
                <label
                  htmlFor="ob-calorie-input"
                  className="text-xs font-medium uppercase tracking-wider text-neutral-500"
                >
                  Daily Calorie Target
                </label>
                <span
                  data-testid="ob-calculated-calories"
                  className="text-2xl font-semibold tracking-tight text-emerald-700 tabular-nums"
                >
                  {Math.round(activeCalories).toLocaleString()} kcal
                </span>
              </div>
              <input
                id="ob-calorie-input"
                type="range"
                min={safeFloor}
                max={4500}
                step={25}
                value={Math.max(safeFloor, Math.min(4500, activeCalories))}
                onChange={(e) => handleCalorieSliderChange(Number(e.target.value))}
                className="w-full accent-emerald-700"
              />
              <input
                aria-label="Manual calorie target"
                type="number"
                min={800}
                max={6000}
                value={activeCalories}
                onChange={(e) => handleCalorieSliderChange(Number(e.target.value) || safeFloor)}
                className="w-full px-3.5 py-2 rounded-xl border border-neutral-200 text-sm text-zinc-900 tabular-nums focus:outline-none focus:border-zinc-900"
              />
            </div>

            {(isBelowFloor || calculated.wasClampedToSafeFloor) && (
              <div
                role="alert"
                className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-2.5"
              >
                <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <p className="text-xs text-amber-900 leading-relaxed">
                  For nutritional safety, daily targets are floored at{' '}
                  <strong className="tabular-nums">{safeFloor.toLocaleString()} kcal/day</strong>.
                  Saving will automatically apply this safe minimum.
                </p>
              </div>
            )}

            {/* Macro Inputs */}
            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <label
                  htmlFor="ob-protein"
                  className="block text-[11px] font-medium text-blue-700 mb-1"
                >
                  Protein (g)
                </label>
                <input
                  id="ob-protein"
                  type="number"
                  min="0"
                  value={activeProtein}
                  onChange={(e) => setCustomProtein(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full px-3 py-2 rounded-xl border border-neutral-200 text-sm text-zinc-900 tabular-nums focus:outline-none focus:border-zinc-900"
                />
              </div>
              <div>
                <label
                  htmlFor="ob-carbs"
                  className="block text-[11px] font-medium text-amber-700 mb-1"
                >
                  Carbs (g)
                </label>
                <input
                  id="ob-carbs"
                  type="number"
                  min="0"
                  value={activeCarbs}
                  onChange={(e) => setCustomCarbs(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full px-3 py-2 rounded-xl border border-neutral-200 text-sm text-zinc-900 tabular-nums focus:outline-none focus:border-zinc-900"
                />
              </div>
              <div>
                <label
                  htmlFor="ob-fat"
                  className="block text-[11px] font-medium text-orange-700 mb-1"
                >
                  Fat (g)
                </label>
                <input
                  id="ob-fat"
                  type="number"
                  min="0"
                  value={activeFat}
                  onChange={(e) => setCustomFat(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full px-3 py-2 rounded-xl border border-neutral-200 text-sm text-zinc-900 tabular-nums focus:outline-none focus:border-zinc-900"
                />
              </div>
            </div>

            {error && <p className="text-xs font-medium text-rose-600">{error}</p>}

            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="px-4 py-3 rounded-xl border border-neutral-200 text-sm font-medium text-zinc-700 hover:bg-neutral-50 flex items-center gap-1"
              >
                <ArrowLeft className="w-4 h-4" strokeWidth={1.75} />
                Back
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleComplete}
                data-testid="ob-finish-btn"
                className="flex-1 py-3 rounded-xl bg-emerald-700 text-white text-sm font-semibold hover:bg-emerald-800 disabled:opacity-50 active:scale-[0.98] transition-transform flex items-center justify-center gap-1.5"
              >
                <Check className="w-4 h-4" strokeWidth={2} />
                {submitting ? 'Saving Plan...' : 'Start Tracking'}
              </button>
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
