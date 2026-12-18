'use client';

import { useState } from 'react';
import { Droplets, Flame, Minus, Plus, X } from 'lucide-react';
import type { ExerciseLog } from '@/types/database';

interface WaterAndExerciseRowProps {
  waterMl: number;
  waterGoalMl: number;
  exerciseLogs: ExerciseLog[];
  onUpdateWater: (nextAmountMl: number) => Promise<void>;
  onAddExercise: (payload: {
    activity_name: string;
    duration_minutes: number;
    calories_burned: number;
  }) => Promise<void>;
}

export function WaterAndExerciseRow({
  waterMl,
  waterGoalMl,
  exerciseLogs,
  onUpdateWater,
  onAddExercise,
}: WaterAndExerciseRowProps) {
  const [waterBusy, setWaterBusy] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [activityName, setActivityName] = useState('');
  const [durationMinutes, setDurationMinutes] = useState('30');
  const [caloriesBurned, setCaloriesBurned] = useState('');
  const [submittingExercise, setSubmittingExercise] = useState(false);
  const [exerciseError, setExerciseError] = useState<string | null>(null);

  const totalBurned = exerciseLogs.reduce(
    (sum, item) => sum + Number(item.calories_burned || 0),
    0
  );
  const waterPct = Math.min(100, Math.round((waterMl / Math.max(1, waterGoalMl)) * 100));

  const handleWaterDelta = async (delta: number) => {
    if (waterBusy) return;
    const nextAmount = Math.max(0, Math.min(20000, waterMl + delta));
    if (nextAmount === waterMl) return;
    setWaterBusy(true);
    try {
      await onUpdateWater(nextAmount);
    } finally {
      setWaterBusy(false);
    }
  };

  const handleExerciseSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingExercise) return;

    const trimmedName = activityName.trim();
    const duration = Number(durationMinutes);
    const burned = Number(caloriesBurned);

    if (!trimmedName) {
      setExerciseError('Enter an activity name.');
      return;
    }
    if (!Number.isFinite(duration) || duration <= 0 || duration > 1440) {
      setExerciseError('Duration must be between 1 and 1440 minutes.');
      return;
    }
    if (!Number.isFinite(burned) || burned < 0 || burned > 10000) {
      setExerciseError('Calories burned must be between 0 and 10,000.');
      return;
    }

    setExerciseError(null);
    setSubmittingExercise(true);
    try {
      await onAddExercise({
        activity_name: trimmedName,
        duration_minutes: Math.round(duration),
        calories_burned: Math.round(burned),
      });
      setActivityName('');
      setDurationMinutes('30');
      setCaloriesBurned('');
      setDrawerOpen(false);
    } finally {
      setSubmittingExercise(false);
    }
  };

  return (
    <>
      <div className="grid grid-cols-2 gap-3">
        {/* Water Tracker Card */}
        <section className="bg-white rounded-2xl border border-neutral-200/80 shadow-card p-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-medium uppercase tracking-wider text-neutral-500">
                Water
              </span>
              <Droplets className="w-4 h-4 text-sky-600" strokeWidth={1.75} />
            </div>
            <p
              data-testid="water-amount-value"
              className="text-lg font-semibold text-zinc-900 tabular-nums mt-2 tracking-tight"
            >
              {waterMl.toLocaleString()}
              <span className="text-xs font-normal text-neutral-400">
                {' '}
                / {waterGoalMl.toLocaleString()} ml
              </span>
            </p>
            <div className="h-1.5 w-full bg-sky-100 rounded-full overflow-hidden mt-2">
              <div
                className="h-full bg-sky-600 rounded-full transition-all duration-300"
                style={{ width: `${waterPct}%` }}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 mt-3.5">
            <button
              type="button"
              disabled={waterBusy || waterMl <= 0}
              onClick={() => handleWaterDelta(-250)}
              data-testid="water-minus-250"
              aria-label="Remove 250 ml water"
              className="py-1.5 rounded-xl border border-neutral-200 text-xs font-medium text-zinc-700 hover:bg-neutral-50 disabled:opacity-40 active:scale-[0.97] transition-transform flex items-center justify-center gap-0.5"
            >
              <Minus className="w-3 h-3" strokeWidth={2} />
              250
            </button>
            <button
              type="button"
              disabled={waterBusy}
              onClick={() => handleWaterDelta(250)}
              data-testid="water-plus-250"
              aria-label="Add 250 ml water"
              className="py-1.5 rounded-xl bg-sky-600 text-white text-xs font-medium hover:bg-sky-700 disabled:opacity-50 active:scale-[0.97] transition-transform flex items-center justify-center gap-0.5"
            >
              <Plus className="w-3 h-3" strokeWidth={2} />
              250
            </button>
          </div>
        </section>

        {/* Exercise Summary Card */}
        <section className="bg-white rounded-2xl border border-neutral-200/80 shadow-card p-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-medium uppercase tracking-wider text-neutral-500">
                Exercise
              </span>
              <Flame className="w-4 h-4 text-emerald-700" strokeWidth={1.75} />
            </div>
            <p
              data-testid="exercise-total-burned"
              className="text-lg font-semibold text-zinc-900 tabular-nums mt-2 tracking-tight"
            >
              {totalBurned.toLocaleString()}
              <span className="text-xs font-normal text-neutral-400"> kcal</span>
            </p>
            <p className="text-xs text-neutral-500 mt-1 truncate">
              {exerciseLogs.length === 0
                ? 'No workouts logged'
                : `${exerciseLogs.length} ${exerciseLogs.length === 1 ? 'session' : 'sessions'}`}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            data-testid="open-exercise-modal"
            className="mt-3.5 w-full py-1.5 rounded-xl bg-zinc-900 text-white text-xs font-medium hover:bg-zinc-800 active:scale-[0.97] transition-transform flex items-center justify-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" strokeWidth={2} />
            Log Workout
          </button>
        </section>
      </div>

      {/* Exercise Modal Drawer */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/40 flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Log workout"
        >
          <div className="w-full max-w-lg bg-white rounded-t-2xl sm:rounded-2xl border border-neutral-200 p-5 pb-safe">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-semibold text-zinc-900">Log Exercise</h3>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close exercise modal"
                className="h-8 w-8 rounded-full flex items-center justify-center text-neutral-500 hover:bg-neutral-100"
              >
                <X className="w-4 h-4" strokeWidth={1.75} />
              </button>
            </div>

            <form onSubmit={handleExerciseSubmit} className="space-y-3.5">
              <div>
                <label
                  htmlFor="exercise-activity"
                  className="block text-xs font-medium text-neutral-600 mb-1"
                >
                  Activity Name
                </label>
                <input
                  id="exercise-activity"
                  type="text"
                  value={activityName}
                  onChange={(e) => setActivityName(e.target.value)}
                  placeholder="e.g., Brisk Walk, Running, Cycling"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-200 text-sm text-zinc-900 focus:outline-none focus:border-zinc-900"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="exercise-duration"
                    className="block text-xs font-medium text-neutral-600 mb-1"
                  >
                    Duration (min)
                  </label>
                  <input
                    id="exercise-duration"
                    type="number"
                    min="1"
                    max="1440"
                    value={durationMinutes}
                    onChange={(e) => setDurationMinutes(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-200 text-sm text-zinc-900 tabular-nums focus:outline-none focus:border-zinc-900"
                    required
                  />
                </div>
                <div>
                  <label
                    htmlFor="exercise-calories"
                    className="block text-xs font-medium text-neutral-600 mb-1"
                  >
                    Calories Burned
                  </label>
                  <input
                    id="exercise-calories"
                    type="number"
                    min="0"
                    max="10000"
                    value={caloriesBurned}
                    onChange={(e) => setCaloriesBurned(e.target.value)}
                    placeholder="250"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-200 text-sm text-zinc-900 tabular-nums focus:outline-none focus:border-zinc-900"
                    required
                  />
                </div>
              </div>

              {exerciseError && (
                <p className="text-xs text-rose-600 font-medium">{exerciseError}</p>
              )}

              <button
                type="submit"
                disabled={submittingExercise}
                data-testid="submit-exercise-btn"
                className="w-full py-2.5 rounded-xl bg-zinc-900 text-white text-sm font-semibold hover:bg-zinc-800 disabled:opacity-50 active:scale-[0.98] transition-transform"
              >
                {submittingExercise ? 'Saving...' : 'Save Workout'}
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
