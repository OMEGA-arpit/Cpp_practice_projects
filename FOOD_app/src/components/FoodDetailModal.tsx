'use client';

import { useEffect, useMemo, useState } from 'react';
import { X } from 'lucide-react';
import { scaleFoodNutrition, sanitizeNonNegativeNumber } from '@/lib/nutrition';
import type { MealType, NormalizedFoodItem } from '@/types/database';

interface FoodDetailModalProps {
  food: NormalizedFoodItem | null;
  mealType: MealType;
  logDate: string;
  onClose: () => void;
  onConfirmLog: (payload: {
    food_name: string;
    brand: string | null;
    barcode: string | null;
    serving_qty: number;
    serving_unit: string;
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
    fiber: number;
  }) => Promise<void>;
}

const QUICK_MULTIPLIERS = [0.5, 1, 1.5, 2];

const MEAL_LABELS: Record<MealType, string> = {
  breakfast: 'Breakfast',
  lunch: 'Lunch',
  dinner: 'Dinner',
  snacks: 'Snacks',
};

export function FoodDetailModal({
  food,
  mealType,
  logDate,
  onClose,
  onConfirmLog,
}: FoodDetailModalProps) {
  const [multiplierStr, setMultiplierStr] = useState('1');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (food) {
      setMultiplierStr('1');
      setError(null);
      setSubmitting(false);
    }
  }, [food]);

  const multiplier = useMemo(() => {
    const parsed = sanitizeNonNegativeNumber(multiplierStr, 0);
    return parsed;
  }, [multiplierStr]);

  const scaled = useMemo(() => {
    if (!food) {
      return { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 };
    }
    return scaleFoodNutrition(food, multiplier);
  }, [food, multiplier]);

  const hasMissingNutrition = Boolean(
    food && food.calories === 0 && food.protein === 0 && food.carbs === 0 && food.fat === 0
  );

  if (!food) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    if (multiplier <= 0 || multiplier > 50) {
      setError('Serving quantity must be greater than 0 and at most 50.');
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      const unitLabel = `${food.serving_size}${food.serving_unit}`;
      await onConfirmLog({
        food_name: food.food_name,
        brand: food.brand,
        barcode: food.barcode,
        serving_qty: multiplier,
        serving_unit: unitLabel,
        calories: scaled.calories,
        protein: scaled.protein,
        carbs: scaled.carbs,
        fat: scaled.fat,
        fiber: scaled.fiber,
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/40 flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Log ${food.food_name}`}
    >
      <div className="w-full max-w-lg bg-white rounded-t-2xl sm:rounded-2xl border border-neutral-200 p-5 pb-safe max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="min-w-0">
            <h3 className="text-base font-semibold text-zinc-900 leading-snug">
              {food.food_name}
            </h3>
            <p className="text-xs text-neutral-500 mt-0.5">
              {food.brand ? `${food.brand} · ` : ''}
              1 serving = {food.serving_size} {food.serving_unit} · {logDate}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close food details"
            className="h-8 w-8 rounded-full flex items-center justify-center text-neutral-500 hover:bg-neutral-100 shrink-0"
          >
            <X className="w-4 h-4" strokeWidth={1.75} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Serving Multiplier Controls */}
          <div>
            <label
              htmlFor="serving-multiplier-input"
              className="block text-[11px] font-medium uppercase tracking-wider text-neutral-500 mb-2"
            >
              Number of Servings
            </label>
            <div className="grid grid-cols-4 gap-2 mb-2.5">
              {QUICK_MULTIPLIERS.map((preset) => {
                const active = Math.abs(multiplier - preset) < 0.001;
                return (
                  <button
                    key={preset}
                    type="button"
                    data-testid={`multiplier-pill-${preset}`}
                    onClick={() => setMultiplierStr(String(preset))}
                    className={`py-2 rounded-xl text-xs font-semibold tabular-nums border transition-colors ${
                      active
                        ? 'bg-zinc-900 text-white border-zinc-900'
                        : 'bg-white text-zinc-700 border-neutral-200 hover:bg-neutral-50'
                    }`}
                  >
                    {preset}x
                  </button>
                );
              })}
            </div>
            <input
              id="serving-multiplier-input"
              data-testid="serving-multiplier-input"
              type="number"
              min="0.1"
              max="50"
              step="0.1"
              value={multiplierStr}
              onChange={(e) => setMultiplierStr(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-200 text-sm font-medium text-zinc-900 tabular-nums focus:outline-none focus:border-zinc-900"
            />
          </div>

          {/* Live Recalculated Nutrition Summary */}
          <div className="rounded-2xl bg-[#F7F7F5] border border-neutral-200/80 p-4">
            <div className="flex items-baseline justify-between pb-3 border-b border-neutral-200/80">
              <span className="text-xs font-medium uppercase tracking-wider text-neutral-500">
                Total Energy
              </span>
              <span
                data-testid="scaled-calories"
                className="text-2xl font-semibold tracking-tight text-zinc-900 tabular-nums"
              >
                {scaled.calories.toLocaleString()}
                <span className="text-xs font-normal text-neutral-500 ml-1">kcal</span>
              </span>
            </div>

            <div className="grid grid-cols-4 gap-2 pt-3 text-center">
              <div>
                <p className="text-[10px] font-medium uppercase tracking-wider text-neutral-500">
                  Protein
                </p>
                <p
                  data-testid="scaled-protein"
                  className="text-sm font-semibold text-blue-600 tabular-nums mt-0.5"
                >
                  {scaled.protein}g
                </p>
              </div>
              <div>
                <p className="text-[10px] font-medium uppercase tracking-wider text-neutral-500">
                  Carbs
                </p>
                <p
                  data-testid="scaled-carbs"
                  className="text-sm font-semibold text-amber-600 tabular-nums mt-0.5"
                >
                  {scaled.carbs}g
                </p>
              </div>
              <div>
                <p className="text-[10px] font-medium uppercase tracking-wider text-neutral-500">
                  Fat
                </p>
                <p
                  data-testid="scaled-fat"
                  className="text-sm font-semibold text-orange-600 tabular-nums mt-0.5"
                >
                  {scaled.fat}g
                </p>
              </div>
              <div>
                <p className="text-[10px] font-medium uppercase tracking-wider text-neutral-500">
                  Fiber
                </p>
                <p className="text-sm font-semibold text-emerald-700 tabular-nums mt-0.5">
                  {scaled.fiber}g
                </p>
              </div>
            </div>
          </div>

          {error && <p className="text-xs text-rose-600 font-medium">{error}</p>}

          {hasMissingNutrition && (
            <p
              data-testid="missing-nutrition-warning"
              className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2.5 font-medium"
            >
              This barcode has no nutrition data on Open Food Facts, so values are
              showing as 0. Search by name for a fuller entry, or use{' '}
              <span className="font-semibold">Create Custom Food</span> to enter
              accurate values yourself.
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            data-testid="confirm-add-food-btn"
            className="w-full py-3 rounded-xl bg-zinc-900 text-white text-sm font-semibold hover:bg-zinc-800 disabled:opacity-50 active:scale-[0.98] transition-transform"
          >
            {submitting ? 'Logging...' : `Add to ${MEAL_LABELS[mealType]}`}
          </button>
        </form>
      </div>
    </div>
  );
}
