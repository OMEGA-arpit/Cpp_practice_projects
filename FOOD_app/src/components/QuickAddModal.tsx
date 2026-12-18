'use client';

import { useState } from 'react';
import { Copy, X, Zap } from 'lucide-react';
import type { MealType } from '@/types/database';

interface QuickAddModalProps {
  open: boolean;
  onClose: () => void;
  onQuickAdd: (payload: {
    meal_type: MealType;
    food_name: string;
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
  }) => Promise<void>;
  onCopyYesterday: () => Promise<number>;
}

const MEAL_OPTIONS: { value: MealType; label: string }[] = [
  { value: 'breakfast', label: 'Breakfast' },
  { value: 'lunch', label: 'Lunch' },
  { value: 'dinner', label: 'Dinner' },
  { value: 'snacks', label: 'Snacks' },
];

export function QuickAddModal({
  open,
  onClose,
  onQuickAdd,
  onCopyYesterday,
}: QuickAddModalProps) {
  const [mealType, setMealType] = useState<MealType>('snacks');
  const [foodName, setFoodName] = useState('Quick Add');
  const [calories, setCalories] = useState('');
  const [protein, setProtein] = useState('');
  const [carbs, setCarbs] = useState('');
  const [fat, setFat] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [copying, setCopying] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    const kcal = Number(calories);
    if (!Number.isFinite(kcal) || kcal <= 0) {
      setFeedback('Enter a valid calorie amount greater than 0.');
      return;
    }

    setFeedback(null);
    setSubmitting(true);
    try {
      await onQuickAdd({
        meal_type: mealType,
        food_name: foodName.trim() || 'Quick Add',
        calories: Math.round(kcal),
        protein: Math.max(0, Number(protein) || 0),
        carbs: Math.max(0, Number(carbs) || 0),
        fat: Math.max(0, Number(fat) || 0),
      });
      setCalories('');
      setProtein('');
      setCarbs('');
      setFat('');
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopy = async () => {
    if (copying) return;
    setFeedback(null);
    setCopying(true);
    try {
      const count = await onCopyYesterday();
      if (count === 0) {
        setFeedback('No meals were logged yesterday to copy.');
      } else {
        onClose();
      }
    } finally {
      setCopying(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/40 flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Quick add calories or copy yesterday"
    >
      <div className="w-full max-w-lg bg-white rounded-t-2xl sm:rounded-2xl border border-neutral-200 p-5 pb-safe max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Zap className="w-4 h-4 text-emerald-700" strokeWidth={1.75} />
            <h3 className="text-base font-semibold text-zinc-900">Quick Actions</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close quick actions"
            className="h-8 w-8 rounded-full flex items-center justify-center text-neutral-500 hover:bg-neutral-100"
          >
            <X className="w-4 h-4" strokeWidth={1.75} />
          </button>
        </div>

        {/* Copy Yesterday's Meals */}
        <button
          type="button"
          disabled={copying}
          onClick={handleCopy}
          data-testid="copy-yesterday-btn"
          className="w-full mb-5 py-3 px-4 rounded-xl border border-neutral-200 bg-neutral-50 hover:bg-neutral-100 text-sm font-medium text-zinc-900 disabled:opacity-50 active:scale-[0.98] transition-transform flex items-center justify-center gap-2"
        >
          <Copy className="w-4 h-4 text-neutral-600" strokeWidth={1.75} />
          {copying ? 'Copying Meals...' : "Copy Yesterday's Meals"}
        </button>

        <div className="border-t border-neutral-100 pt-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-neutral-500 mb-3">
            Quick Add Calories & Macros
          </p>

          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="quick-meal"
                  className="block text-xs font-medium text-neutral-600 mb-1"
                >
                  Meal
                </label>
                <select
                  id="quick-meal"
                  value={mealType}
                  onChange={(e) => setMealType(e.target.value as MealType)}
                  className="w-full px-3 py-2.5 rounded-xl border border-neutral-200 text-sm text-zinc-900 bg-white focus:outline-none focus:border-zinc-900"
                >
                  {MEAL_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label
                  htmlFor="quick-label"
                  className="block text-xs font-medium text-neutral-600 mb-1"
                >
                  Label
                </label>
                <input
                  id="quick-label"
                  type="text"
                  value={foodName}
                  onChange={(e) => setFoodName(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-neutral-200 text-sm text-zinc-900 focus:outline-none focus:border-zinc-900"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="quick-calories"
                className="block text-xs font-medium text-neutral-600 mb-1"
              >
                Calories (kcal)
              </label>
              <input
                id="quick-calories"
                type="number"
                min="1"
                value={calories}
                onChange={(e) => setCalories(e.target.value)}
                placeholder="350"
                className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-200 text-sm text-zinc-900 tabular-nums focus:outline-none focus:border-zinc-900"
                required
              />
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <label
                  htmlFor="quick-protein"
                  className="block text-xs font-medium text-neutral-600 mb-1"
                >
                  Protein (g)
                </label>
                <input
                  id="quick-protein"
                  type="number"
                  min="0"
                  step="0.1"
                  value={protein}
                  onChange={(e) => setProtein(e.target.value)}
                  placeholder="0"
                  className="w-full px-3 py-2 rounded-xl border border-neutral-200 text-sm text-zinc-900 tabular-nums focus:outline-none focus:border-zinc-900"
                />
              </div>
              <div>
                <label
                  htmlFor="quick-carbs"
                  className="block text-xs font-medium text-neutral-600 mb-1"
                >
                  Carbs (g)
                </label>
                <input
                  id="quick-carbs"
                  type="number"
                  min="0"
                  step="0.1"
                  value={carbs}
                  onChange={(e) => setCarbs(e.target.value)}
                  placeholder="0"
                  className="w-full px-3 py-2 rounded-xl border border-neutral-200 text-sm text-zinc-900 tabular-nums focus:outline-none focus:border-zinc-900"
                />
              </div>
              <div>
                <label
                  htmlFor="quick-fat"
                  className="block text-xs font-medium text-neutral-600 mb-1"
                >
                  Fat (g)
                </label>
                <input
                  id="quick-fat"
                  type="number"
                  min="0"
                  step="0.1"
                  value={fat}
                  onChange={(e) => setFat(e.target.value)}
                  placeholder="0"
                  className="w-full px-3 py-2 rounded-xl border border-neutral-200 text-sm text-zinc-900 tabular-nums focus:outline-none focus:border-zinc-900"
                />
              </div>
            </div>

            {feedback && (
              <p className="text-xs text-rose-600 font-medium">{feedback}</p>
            )}

            <button
              type="submit"
              disabled={submitting}
              data-testid="quick-add-submit-btn"
              className="w-full py-2.5 rounded-xl bg-zinc-900 text-white text-sm font-semibold hover:bg-zinc-800 disabled:opacity-50 active:scale-[0.98] transition-transform"
            >
              {submitting ? 'Adding...' : 'Add to Diary'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
