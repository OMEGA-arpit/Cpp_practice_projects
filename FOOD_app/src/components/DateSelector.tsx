'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';
import { formatDisplayDate, formatLocalDate, shiftLocalDate } from '@/lib/nutrition';

interface DateSelectorProps {
  selectedDate: string;
  onChangeDate: (nextDate: string) => void;
}

export function DateSelector({ selectedDate, onChangeDate }: DateSelectorProps) {
  const todayStr = formatLocalDate();
  const isToday = selectedDate === todayStr;

  return (
    <header className="sticky top-0 z-20 bg-[#F7F7F5]/95 border-b border-neutral-200/80">
      <div className="max-w-lg mx-auto px-4 h-14 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => onChangeDate(shiftLocalDate(selectedDate, -1))}
          aria-label="Previous day"
          className="h-9 w-9 rounded-full bg-white border border-neutral-200/80 flex items-center justify-center text-zinc-700 hover:bg-neutral-100 active:scale-[0.96] transition-transform"
        >
          <ChevronLeft className="w-4 h-4" strokeWidth={1.75} />
        </button>

        <div className="flex items-center gap-2 min-w-0">
          <span
            data-testid="selected-date-label"
            className="text-sm font-semibold tracking-tight text-zinc-900 truncate"
          >
            {formatDisplayDate(selectedDate, todayStr)}
          </span>
          {!isToday && (
            <button
              type="button"
              onClick={() => onChangeDate(todayStr)}
              className="px-2.5 py-1 rounded-full bg-zinc-900 text-white text-[11px] font-medium hover:bg-zinc-800 active:scale-[0.97] transition-transform"
            >
              Today
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => onChangeDate(shiftLocalDate(selectedDate, 1))}
          aria-label="Next day"
          className="h-9 w-9 rounded-full bg-white border border-neutral-200/80 flex items-center justify-center text-zinc-700 hover:bg-neutral-100 active:scale-[0.96] transition-transform"
        >
          <ChevronRight className="w-4 h-4" strokeWidth={1.75} />
        </button>
      </div>
    </header>
  );
}
