'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ChevronDown, ChevronUp, Plus, Trash2 } from 'lucide-react';
import type { FoodLog, MealType } from '@/types/database';

interface MealSectionCardProps {
  mealType: MealType;
  title: string;
  selectedDate: string;
  items: FoodLog[];
  onDeleteItem: (id: string) => Promise<void>;
}

export function MealSectionCard({
  mealType,
  title,
  selectedDate,
  items,
  onDeleteItem,
}: MealSectionCardProps) {
  const [expanded, setExpanded] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const totalCalories = items.reduce((sum, item) => sum + Number(item.calories || 0), 0);

  const handleDelete = async (id: string) => {
    if (deletingId) return;
    setDeletingId(id);
    try {
      await onDeleteItem(id);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <section
      data-testid={`meal-section-${mealType}`}
      className="bg-white rounded-2xl border border-neutral-200/80 shadow-card overflow-hidden"
    >
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        className="w-full px-4 py-3.5 flex items-center justify-between text-left hover:bg-neutral-50/70 transition-colors"
      >
        <div>
          <h2 className="text-sm font-semibold text-zinc-900">{title}</h2>
          <p className="text-xs text-neutral-500 mt-0.5 tabular-nums">
            {items.length} {items.length === 1 ? 'item' : 'items'}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <span className="text-sm font-semibold text-zinc-900 tabular-nums">
            {Math.round(totalCalories).toLocaleString()}
            <span className="text-xs font-normal text-neutral-500 ml-1">kcal</span>
          </span>
          {expanded ? (
            <ChevronUp className="w-4 h-4 text-neutral-400" strokeWidth={1.75} />
          ) : (
            <ChevronDown className="w-4 h-4 text-neutral-400" strokeWidth={1.75} />
          )}
        </div>
      </button>

      {expanded && (
        <div className="border-t border-neutral-100">
          {items.length > 0 ? (
            <ul className="divide-y divide-neutral-100">
              {items.map((item) => (
                <li
                  key={item.id}
                  data-testid={`food-log-item-${item.id}`}
                  className="px-4 py-3 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-zinc-900 truncate">
                      {item.food_name}
                    </p>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mt-1">
                      <span className="text-xs text-neutral-500 tabular-nums">
                        {item.serving_qty} {item.serving_unit}
                      </span>
                      <span className="text-neutral-300">·</span>
                      <span className="text-[11px] font-medium text-blue-700 tabular-nums">
                        P {Math.round(Number(item.protein || 0))}g
                      </span>
                      <span className="text-[11px] font-medium text-amber-700 tabular-nums">
                        C {Math.round(Number(item.carbs || 0))}g
                      </span>
                      <span className="text-[11px] font-medium text-orange-700 tabular-nums">
                        F {Math.round(Number(item.fat || 0))}g
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-sm font-semibold text-zinc-900 tabular-nums">
                      {Math.round(Number(item.calories || 0))}
                    </span>
                    <button
                      type="button"
                      disabled={deletingId === item.id}
                      onClick={() => handleDelete(item.id)}
                      aria-label={`Delete ${item.food_name}`}
                      className="h-8 w-8 rounded-lg flex items-center justify-center text-neutral-400 hover:text-rose-600 hover:bg-rose-50 disabled:opacity-40 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" strokeWidth={1.75} />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-4 py-3 text-xs text-neutral-400">
              No foods logged for {title.toLowerCase()} yet.
            </p>
          )}

          <div className="px-4 py-3 bg-neutral-50/60 border-t border-neutral-100">
            <Link
              href={`/log-food?meal=${mealType}&date=${selectedDate}`}
              data-testid={`add-food-${mealType}`}
              className="w-full py-2 px-3 rounded-xl border border-neutral-200 bg-white text-xs font-semibold text-zinc-900 hover:bg-neutral-50 active:scale-[0.98] transition-transform flex items-center justify-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" strokeWidth={2} />
              Add Food
            </Link>
          </div>
        </div>
      )}
    </section>
  );
}
