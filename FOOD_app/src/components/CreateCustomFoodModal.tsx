'use client';

import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { sanitizeNonNegativeNumber } from '@/lib/nutrition';

interface CreateCustomFoodModalProps {
  open: boolean;
  initialBarcode?: string | null;
  onClose: () => void;
  onCreate: (
    payload: {
      food_name: string;
      brand: string | null;
      barcode: string | null;
      serving_size: number;
      serving_unit: string;
      calories: number;
      protein: number;
      carbs: number;
      fat: number;
      fiber: number;
    },
    logImmediately: boolean
  ) => Promise<void>;
}

export function CreateCustomFoodModal({
  open,
  initialBarcode,
  onClose,
  onCreate,
}: CreateCustomFoodModalProps) {
  const [foodName, setFoodName] = useState('');
  const [brand, setBrand] = useState('');
  const [barcode, setBarcode] = useState('');
  const [servingSize, setServingSize] = useState('100');
  const [servingUnit, setServingUnit] = useState('g');
  const [calories, setCalories] = useState('');
  const [protein, setProtein] = useState('0');
  const [carbs, setCarbs] = useState('0');
  const [fat, setFat] = useState('0');
  const [fiber, setFiber] = useState('0');
  const [logImmediately, setLogImmediately] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setBarcode(initialBarcode ?? '');
      setError(null);
    }
  }, [open, initialBarcode]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    const trimmedName = foodName.trim();
    const parsedServingSize = sanitizeNonNegativeNumber(servingSize, 0);
    const parsedCalories = sanitizeNonNegativeNumber(calories, -1);

    if (!trimmedName) {
      setError('Food name is required.');
      return;
    }
    if (parsedServingSize <= 0) {
      setError('Serving size must be greater than 0.');
      return;
    }
    if (parsedCalories < 0) {
      setError('Calories must be 0 or greater.');
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      await onCreate(
        {
          food_name: trimmedName,
          brand: brand.trim() || null,
          barcode: barcode.trim() || null,
          serving_size: parsedServingSize,
          serving_unit: servingUnit.trim() || 'g',
          calories: Math.round(parsedCalories),
          protein: sanitizeNonNegativeNumber(protein, 0),
          carbs: sanitizeNonNegativeNumber(carbs, 0),
          fat: sanitizeNonNegativeNumber(fat, 0),
          fiber: sanitizeNonNegativeNumber(fiber, 0),
        },
        logImmediately
      );
      setFoodName('');
      setBrand('');
      setBarcode('');
      setCalories('');
      setProtein('0');
      setCarbs('0');
      setFat('0');
      setFiber('0');
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/40 flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Create custom food"
    >
      <div className="w-full max-w-lg bg-white rounded-t-2xl sm:rounded-2xl border border-neutral-200 p-5 pb-safe max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-semibold text-zinc-900">Create Custom Food</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close custom food modal"
            className="h-8 w-8 rounded-full flex items-center justify-center text-neutral-500 hover:bg-neutral-100"
          >
            <X className="w-4 h-4" strokeWidth={1.75} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label
              htmlFor="custom-food-name"
              className="block text-xs font-medium text-neutral-600 mb-1"
            >
              Food Name
            </label>
            <input
              id="custom-food-name"
              type="text"
              value={foodName}
              onChange={(e) => setFoodName(e.target.value)}
              placeholder="e.g., Homemade Protein Oats"
              className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-200 text-sm text-zinc-900 focus:outline-none focus:border-zinc-900"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="custom-food-brand"
                className="block text-xs font-medium text-neutral-600 mb-1"
              >
                Brand (Optional)
              </label>
              <input
                id="custom-food-brand"
                type="text"
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                placeholder="Homemade"
                className="w-full px-3 py-2 rounded-xl border border-neutral-200 text-sm text-zinc-900 focus:outline-none focus:border-zinc-900"
              />
            </div>
            <div>
              <label
                htmlFor="custom-food-barcode"
                className="block text-xs font-medium text-neutral-600 mb-1"
              >
                Barcode (Optional)
              </label>
              <input
                id="custom-food-barcode"
                type="text"
                value={barcode}
                onChange={(e) => setBarcode(e.target.value)}
                placeholder="UPC / EAN"
                className="w-full px-3 py-2 rounded-xl border border-neutral-200 text-sm text-zinc-900 tabular-nums focus:outline-none focus:border-zinc-900"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div>
              <label
                htmlFor="custom-serving-size"
                className="block text-xs font-medium text-neutral-600 mb-1"
              >
                Serving Size
              </label>
              <input
                id="custom-serving-size"
                type="number"
                min="0.1"
                step="0.1"
                value={servingSize}
                onChange={(e) => setServingSize(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-neutral-200 text-sm text-zinc-900 tabular-nums focus:outline-none focus:border-zinc-900"
                required
              />
            </div>
            <div>
              <label
                htmlFor="custom-serving-unit"
                className="block text-xs font-medium text-neutral-600 mb-1"
              >
                Unit
              </label>
              <input
                id="custom-serving-unit"
                type="text"
                value={servingUnit}
                onChange={(e) => setServingUnit(e.target.value)}
                placeholder="g, ml, cup"
                className="w-full px-3 py-2 rounded-xl border border-neutral-200 text-sm text-zinc-900 focus:outline-none focus:border-zinc-900"
                required
              />
            </div>
            <div>
              <label
                htmlFor="custom-calories"
                className="block text-xs font-medium text-neutral-600 mb-1"
              >
                Calories
              </label>
              <input
                id="custom-calories"
                type="number"
                min="0"
                value={calories}
                onChange={(e) => setCalories(e.target.value)}
                placeholder="320"
                className="w-full px-3 py-2 rounded-xl border border-neutral-200 text-sm text-zinc-900 tabular-nums focus:outline-none focus:border-zinc-900"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-4 gap-2">
            <div>
              <label
                htmlFor="custom-protein"
                className="block text-[11px] font-medium text-neutral-600 mb-1"
              >
                Protein (g)
              </label>
              <input
                id="custom-protein"
                type="number"
                min="0"
                step="0.1"
                value={protein}
                onChange={(e) => setProtein(e.target.value)}
                className="w-full px-2.5 py-2 rounded-xl border border-neutral-200 text-sm text-zinc-900 tabular-nums focus:outline-none focus:border-zinc-900"
              />
            </div>
            <div>
              <label
                htmlFor="custom-carbs"
                className="block text-[11px] font-medium text-neutral-600 mb-1"
              >
                Carbs (g)
              </label>
              <input
                id="custom-carbs"
                type="number"
                min="0"
                step="0.1"
                value={carbs}
                onChange={(e) => setCarbs(e.target.value)}
                className="w-full px-2.5 py-2 rounded-xl border border-neutral-200 text-sm text-zinc-900 tabular-nums focus:outline-none focus:border-zinc-900"
              />
            </div>
            <div>
              <label
                htmlFor="custom-fat"
                className="block text-[11px] font-medium text-neutral-600 mb-1"
              >
                Fat (g)
              </label>
              <input
                id="custom-fat"
                type="number"
                min="0"
                step="0.1"
                value={fat}
                onChange={(e) => setFat(e.target.value)}
                className="w-full px-2.5 py-2 rounded-xl border border-neutral-200 text-sm text-zinc-900 tabular-nums focus:outline-none focus:border-zinc-900"
              />
            </div>
            <div>
              <label
                htmlFor="custom-fiber"
                className="block text-[11px] font-medium text-neutral-600 mb-1"
              >
                Fiber (g)
              </label>
              <input
                id="custom-fiber"
                type="number"
                min="0"
                step="0.1"
                value={fiber}
                onChange={(e) => setFiber(e.target.value)}
                className="w-full px-2.5 py-2 rounded-xl border border-neutral-200 text-sm text-zinc-900 tabular-nums focus:outline-none focus:border-zinc-900"
              />
            </div>
          </div>

          <label className="flex items-center gap-2.5 pt-1 cursor-pointer">
            <input
              type="checkbox"
              checked={logImmediately}
              onChange={(e) => setLogImmediately(e.target.checked)}
              className="h-4 w-4 rounded border-neutral-300 text-emerald-700 focus:ring-emerald-700"
            />
            <span className="text-xs font-medium text-zinc-800">
              Save and log immediately to today&apos;s diary
            </span>
          </label>

          {error && <p className="text-xs text-rose-600 font-medium">{error}</p>}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 rounded-xl bg-zinc-900 text-white text-sm font-semibold hover:bg-zinc-800 disabled:opacity-50 active:scale-[0.98] transition-transform"
          >
            {submitting ? 'Saving...' : 'Save Custom Food'}
          </button>
        </form>
      </div>
    </div>
  );
}
