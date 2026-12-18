'use client';

interface CalorieRingCardProps {
  calorieGoal: number;
  foodCalories: number;
  exerciseCalories: number;
  protein: number;
  proteinGoal: number;
  carbs: number;
  carbsGoal: number;
  fat: number;
  fatGoal: number;
}

interface MacroBarProps {
  label: string;
  current: number;
  target: number;
  barColorClass: string;
  trackColorClass: string;
  testId: string;
}

function MacroBar({
  label,
  current,
  target,
  barColorClass,
  trackColorClass,
  testId,
}: MacroBarProps) {
  const safeTarget = Math.max(1, target);
  const pct = Math.min(100, Math.round((current / safeTarget) * 100));

  return (
    <div className="space-y-1.5" data-testid={testId}>
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-[11px] font-medium uppercase tracking-wider text-neutral-500">
          {label}
        </span>
        <span className="text-xs font-medium text-zinc-900 tabular-nums">
          {Math.round(current)}
          <span className="text-neutral-400 font-normal"> / {Math.round(target)}g</span>
        </span>
      </div>
      <div className={`h-2 w-full rounded-full overflow-hidden ${trackColorClass}`}>
        <div
          className={`h-full rounded-full transition-all duration-300 ${barColorClass}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

export function CalorieRingCard({
  calorieGoal,
  foodCalories,
  exerciseCalories,
  protein,
  proteinGoal,
  carbs,
  carbsGoal,
  fat,
  fatGoal,
}: CalorieRingCardProps) {
  const netGoal = Math.max(1, calorieGoal + exerciseCalories);
  const remaining = Math.round(calorieGoal - foodCalories + exerciseCalories);
  const isOverBudget = remaining < 0;

  const progressRatio = Math.min(1, Math.max(0, foodCalories / netGoal));
  const radius = 66;
  const strokeWidth = 11;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - progressRatio);

  const ringStrokeColor = isOverBudget ? '#E11D48' : '#10B981';

  return (
    <section className="bg-white rounded-2xl border border-neutral-200/80 shadow-card p-5">
      <div className="flex flex-col items-center">
        <div className="relative w-44 h-44 flex items-center justify-center">
          <svg
            className="w-full h-full -rotate-90"
            viewBox="0 0 160 160"
            role="img"
            aria-label={`Remaining calories ${remaining}`}
          >
            <circle
              cx="80"
              cy="80"
              r={radius}
              fill="none"
              stroke="#F3F4F6"
              strokeWidth={strokeWidth}
            />
            <circle
              cx="80"
              cy="80"
              r={radius}
              fill="none"
              stroke={ringStrokeColor}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              className="transition-all duration-500 ease-out"
            />
          </svg>

          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="text-[11px] font-medium uppercase tracking-wider text-neutral-500">
              {isOverBudget ? 'Over Budget' : 'Remaining'}
            </span>
            <span
              data-testid="remaining-calories"
              className={`text-3xl font-semibold tracking-tight tabular-nums mt-0.5 ${
                isOverBudget ? 'text-rose-600' : 'text-zinc-900'
              }`}
            >
              {Math.abs(remaining).toLocaleString()}
            </span>
            <span className="text-[11px] text-neutral-500 mt-0.5">kcal</span>
          </div>
        </div>

        {/* Goal - Food + Exercise breakdown */}
        <div className="w-full grid grid-cols-3 gap-2 mt-4 pt-4 border-t border-neutral-100 text-center">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-wider text-neutral-500">
              Goal
            </p>
            <p
              data-testid="calorie-goal-value"
              className="text-sm font-semibold text-zinc-900 tabular-nums mt-0.5"
            >
              {Math.round(calorieGoal).toLocaleString()}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-medium uppercase tracking-wider text-neutral-500">
              Food
            </p>
            <p
              data-testid="food-calories-value"
              className="text-sm font-semibold text-zinc-900 tabular-nums mt-0.5"
            >
              {Math.round(foodCalories).toLocaleString()}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-medium uppercase tracking-wider text-neutral-500">
              Exercise
            </p>
            <p
              data-testid="exercise-calories-value"
              className="text-sm font-semibold text-emerald-700 tabular-nums mt-0.5"
            >
              +{Math.round(exerciseCalories).toLocaleString()}
            </p>
          </div>
        </div>
      </div>

      {/* Horizontal Macro Progress Bars */}
      <div className="mt-5 pt-4 border-t border-neutral-100 space-y-3">
        <MacroBar
          label="Protein"
          current={protein}
          target={proteinGoal}
          barColorClass="bg-blue-600"
          trackColorClass="bg-blue-100/70"
          testId="macro-bar-protein"
        />
        <MacroBar
          label="Carbs"
          current={carbs}
          target={carbsGoal}
          barColorClass="bg-amber-600"
          trackColorClass="bg-amber-100/70"
          testId="macro-bar-carbs"
        />
        <MacroBar
          label="Fat"
          current={fat}
          target={fatGoal}
          barColorClass="bg-orange-600"
          trackColorClass="bg-orange-100/70"
          testId="macro-bar-fat"
        />
      </div>
    </section>
  );
}
