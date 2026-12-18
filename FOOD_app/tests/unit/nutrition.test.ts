import { describe, expect, it } from 'vitest';
import {
  SAFE_CALORIE_FLOOR_FEMALE,
  SAFE_CALORIE_FLOOR_MALE,
  calculateBMR,
  calculateMacroSplit,
  calculateNutritionTargets,
  calculateTDEE,
  formatDisplayDate,
  formatLocalDate,
  isValidLocalDateString,
  normalizeOpenFoodFactsProduct,
  parseLocalDate,
  scaleFoodNutrition,
  shiftLocalDate,
} from '@/lib/nutrition';

describe('Mifflin-St Jeor BMR, TDEE & Safe Calorie Floors', () => {
  it('calculates male and female BMR accurately', () => {
    // Male: 10*80 + 6.25*180 - 5*30 + 5 = 800 + 1125 - 150 + 5 = 1780
    expect(
      calculateBMR({ gender: 'male', weightKg: 80, heightCm: 180, age: 30 })
    ).toBe(1780);

    // Female: 10*60 + 6.25*165 - 5*28 - 161 = 600 + 1031.25 - 140 - 161 = 1330.25 -> 1330
    expect(
      calculateBMR({ gender: 'female', weightKg: 60, heightCm: 165, age: 28 })
    ).toBe(1330);
  });

  it('applies activity multipliers cleanly for TDEE', () => {
    expect(calculateTDEE(1780, 'sedentary')).toBe(Math.round(1780 * 1.2));
    expect(calculateTDEE(1780, 'moderately_active')).toBe(Math.round(1780 * 1.55));
    expect(calculateTDEE(1780, 'very_active')).toBe(Math.round(1780 * 1.725));
  });

  it('enforces safe minimum calorie floor for female weight loss (1,200 kcal)', () => {
    const result = calculateNutritionTargets({
      gender: 'female',
      weightKg: 48,
      heightCm: 152,
      age: 45,
      activityLevel: 'sedentary',
      goal: 'lose',
    });

    expect(result.wasClampedToSafeFloor).toBe(true);
    expect(result.dailyCalorieGoal).toBe(SAFE_CALORIE_FLOOR_FEMALE);
    expect(result.safeFloorCalories).toBe(1200);
  });

  it('enforces safe minimum calorie floor for male weight loss (1,500 kcal)', () => {
    const result = calculateNutritionTargets({
      gender: 'male',
      weightKg: 52,
      heightCm: 160,
      age: 55,
      activityLevel: 'sedentary',
      goal: 'lose',
    });

    expect(result.wasClampedToSafeFloor).toBe(true);
    expect(result.dailyCalorieGoal).toBe(SAFE_CALORIE_FLOOR_MALE);
    expect(result.safeFloorCalories).toBe(1500);
  });

  it('calculates weight gain surplus and valid macro splits', () => {
    const result = calculateNutritionTargets({
      gender: 'male',
      weightKg: 75,
      heightCm: 178,
      age: 26,
      activityLevel: 'moderately_active',
      goal: 'gain',
    });

    expect(result.wasClampedToSafeFloor).toBe(false);
    expect(result.dailyCalorieGoal).toBe(result.tdee + 300);

    const macros = calculateMacroSplit(result.dailyCalorieGoal, 'gain');
    expect(macros.proteinGoalG).toBeGreaterThan(0);
    expect(macros.carbsGoalG).toBeGreaterThan(0);
    expect(macros.fatGoalG).toBeGreaterThan(0);
  });
});

describe('Open Food Facts Normalizer & Serving Multipliers', () => {
  it('drops products with missing names safely', () => {
    expect(normalizeOpenFoodFactsProduct(null)).toBeNull();
    expect(normalizeOpenFoodFactsProduct({ product_name: '   ' })).toBeNull();
  });

  it('sanitizes null, NaN, negative macros, and 0g serving sizes', () => {
    const item = normalizeOpenFoodFactsProduct({
      code: '000123456',
      product_name: 'Dirty Payload Yogurt',
      brands: 'Brand A, Brand B',
      serving_quantity: 0,
      serving_size: '0g',
      nutriments: {
        'energy-kcal_100g': '140',
        proteins_100g: -5,
        carbohydrates_100g: 'not-a-number',
        fat_100g: null,
        fiber_100g: undefined,
      },
    });

    expect(item).not.toBeNull();
    expect(item?.food_name).toBe('Dirty Payload Yogurt');
    expect(item?.brand).toBe('Brand A');
    expect(item?.serving_size).toBe(100);
    expect(item?.serving_unit).toBe('g');
    expect(item?.calories).toBe(140);
    expect(item?.protein).toBe(0);
    expect(item?.carbs).toBe(0);
    expect(item?.fat).toBe(0);
    expect(item?.fiber).toBe(0);
  });

  it('scales decimal serving multipliers accurately (0.33x, 1.5x, 2.75x)', () => {
    const base = {
      calories: 200,
      protein: 18,
      carbs: 22,
      fat: 6,
      fiber: 4,
    };

    const third = scaleFoodNutrition(base, 0.33);
    expect(third.calories).toBe(66);
    expect(third.protein).toBe(5.9);

    const oneAndHalf = scaleFoodNutrition(base, 1.5);
    expect(oneAndHalf.calories).toBe(300);
    expect(oneAndHalf.protein).toBe(27);
    expect(oneAndHalf.carbs).toBe(33);
    expect(oneAndHalf.fat).toBe(9);

    const twoSeventyFive = scaleFoodNutrition(base, 2.75);
    expect(twoSeventyFive.calories).toBe(550);
    expect(twoSeventyFive.fiber).toBe(11);

    // Negative multiplier safely clamps to 0
    const neg = scaleFoodNutrition(base, -2);
    expect(neg.calories).toBe(0);
  });
});

describe('Local Timezone Date Utilities', () => {
  it('formats local midnight and late-night timestamps without UTC drift', () => {
    const lateNight = new Date(2026, 11, 18, 23, 59, 59); // Dec 18, 2026 23:59:59 local
    const earlyMorning = new Date(2026, 11, 19, 0, 0, 1); // Dec 19, 2026 00:00:01 local

    expect(formatLocalDate(lateNight)).toBe('2026-12-18');
    expect(formatLocalDate(earlyMorning)).toBe('2026-12-19');
  });

  it('shifts dates across month and year boundaries cleanly', () => {
    expect(shiftLocalDate('2026-12-31', 1)).toBe('2027-01-01');
    expect(shiftLocalDate('2027-01-01', -1)).toBe('2026-12-31');
    expect(shiftLocalDate('2024-03-01', -1)).toBe('2024-02-29'); // Leap year
  });

  it('validates and formats display labels accurately', () => {
    expect(isValidLocalDateString('2026-12-18')).toBe(true);
    expect(isValidLocalDateString('2026-02-30')).toBe(false);
    expect(isValidLocalDateString('invalid')).toBe(false);

    const parsed = parseLocalDate('2026-12-18');
    expect(formatLocalDate(parsed)).toBe('2026-12-18');
    expect(formatDisplayDate('2026-12-18', '2026-12-18')).toContain('Today');
    expect(formatDisplayDate('2026-12-17', '2026-12-18')).toContain('Yesterday');
    expect(formatDisplayDate('2026-12-19', '2026-12-18')).toContain('Tomorrow');
  });
});
